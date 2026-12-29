import { Hono } from "hono";
import type { App } from "./comun.ts";

const VIGENCIA = 120_000;

/** Columnas que una acción puede cambiar. Deben coincidir con los disparadores de 0006_deshacer.sql. */
const EDITABLES = {
  dishes: ["price", "available"],
  orders: ["table_id", "status", "delivery_status", "courier", "dispatched_at", "delivered_at"],
  order_items: ["status"],
  cash_sessions: ["closed_at", "counted_amount"],
  purchases: ["status", "confirmed_date", "supplier_note", "replied_by", "replied_at", "received_at", "invoice_number", "invoiced_at", "resolution", "closed_at"],
  purchase_items: ["confirmed_qty", "confirmed_price", "received_qty", "rejected_qty", "invoiced_qty", "invoiced_price"],
};
/** En este orden, para borrar primero lo que depende de otra fila. */
const CREADAS = ["stock_movements", "payments", "cash_movements", "cash_sessions", "purchase_items", "purchases", "order_items", "orders", "dishes"];

/**
 * Ejecuta los cambios en una transacción y anota cómo deshacerlos.
 * `accion` es null si no cambió nada.
 */
export async function registrar<T = unknown>(db: D1Database, cambios: D1PreparedStatement[]) {
  const r = await db.batch<T>([
    db.prepare("INSERT INTO actions (created_at, open) VALUES (?, 1)").bind(Date.now()),
    ...cambios,
    db.prepare("SELECT id FROM actions a WHERE open = 1 AND EXISTS (SELECT 1 FROM action_log WHERE action_id = a.id)"),
    db.prepare("UPDATE actions SET open = 0 WHERE open = 1"),
  ]);
  const accion = (r.at(-2)?.results as { id: number }[] | undefined)?.[0]?.id ?? null;
  return { r: r.slice(1, -2), accion };
}

export const acciones = new Hono<App>();

/** Vuelve atrás una acción reciente, salvo que otra posterior haya cambiado lo mismo. */
acciones.post("/acciones/:id/deshacer", async (c) => {
  const db = c.env.DB;
  const marca = crypto.randomUUID();
  const accion = "(SELECT id FROM actions WHERE undone = ?)";
  try {
    const [r] = await db.batch([
      db
        .prepare(
          `UPDATE actions SET undone = ?1 WHERE id = ?2 AND undone IS NULL AND created_at > ?3
           AND NOT EXISTS (
             SELECT 1 FROM action_log l
             JOIN action_log x ON x.action_id > l.action_id
               AND ((x.tbl = l.tbl AND x.row_id = l.row_id) OR (x.tbl = 'orders' AND x.row_id = l.order_id))
             JOIN actions a ON a.id = x.action_id AND a.undone IS NULL
             WHERE l.action_id = ?2)
           -- Un conteo posterior ya incluye ese movimiento.
           AND NOT EXISTS (
             SELECT 1 FROM action_log l JOIN stock_movements m ON m.id = l.row_id
             JOIN stock_movements n ON n.supply_id = m.supply_id AND n.kind = 'count' AND n.id > m.id
             WHERE l.action_id = ?2 AND l.tbl = 'stock_movements')
           -- Una caja cerrada ya no cambia.
           AND NOT EXISTS (
             SELECT 1 FROM action_log l
             JOIN (SELECT 'payments' AS tbl, id, session_id FROM payments
                   UNION ALL SELECT 'cash_movements', id, session_id FROM cash_movements) p ON p.tbl = l.tbl AND p.id = l.row_id
             JOIN cash_sessions s ON s.id = p.session_id AND s.closed_at IS NOT NULL
             WHERE l.action_id = ?2)`,
        )
        .bind(marca, Number(c.req.param("id")), Date.now() - VIGENCIA),
      ...CREADAS.map((t) =>
        db.prepare(`DELETE FROM ${t} WHERE id IN (SELECT row_id FROM action_log WHERE tbl = '${t}' AND old IS NULL AND action_id = ${accion})`).bind(marca),
      ),
      ...Object.entries(EDITABLES).map(([t, columnas]) =>
        db
          .prepare(
            `UPDATE ${t} SET ${columnas.map((k) => `${k} = l.old ->> '${k}'`).join(", ")} FROM action_log l
             WHERE l.row_id = ${t}.id AND l.id IN (SELECT MIN(id) FROM action_log WHERE tbl = '${t}' AND action_id = ${accion} GROUP BY row_id) AND l.old IS NOT NULL`,
          )
          .bind(marca),
      ),
    ]);
    if (r?.meta.changes) return c.json({ ok: true });
  } catch (e) {
    if (!/UNIQUE|FOREIGN KEY/.test(String(e))) throw e;
  }
  return c.json({ error: "Ya no se puede deshacer: hubo cambios después." }, 409);
});
