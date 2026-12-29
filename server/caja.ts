import { Hono } from "hono";
import { registrar } from "./acciones.ts";
import { type App, cuerpo, entero, monto, texto } from "./comun.ts";

export const caja = new Hono<App>();

caja.get("/caja", async (c) => {
  const db = c.env.DB;
  const [actual, movimientos, cierres] = await db.batch([
    db.prepare("SELECT * FROM cash_summary WHERE closed_at IS NULL"),
    db.prepare(
      `SELECT m.id, m.amount, m.reason, m.created_at FROM cash_movements m
       JOIN cash_sessions s ON s.id = m.session_id WHERE s.closed_at IS NULL ORDER BY m.id DESC`,
    ),
    db.prepare("SELECT * FROM cash_summary WHERE closed_at IS NOT NULL ORDER BY closed_at DESC LIMIT 7"),
  ]);
  return c.json({ actual: actual?.results[0] ?? null, movimientos: movimientos?.results, cierres: cierres?.results });
});

caja.post("/caja/abrir", async (c) => {
  const b = await cuerpo(c);
  if (!monto(b.amount)) return c.json({ error: "Escribe el efectivo inicial." }, 400);
  const { accion } = await registrar(c.env.DB, [
    c.env.DB.prepare(
      `INSERT INTO cash_sessions (staff_id, opened_at, opening_amount)
       SELECT id, ?, ? FROM staff WHERE id = ? AND role IN ('caja', 'dueno')
       AND NOT EXISTS (SELECT 1 FROM cash_sessions WHERE closed_at IS NULL)`,
    ).bind(Date.now(), b.amount, Number(b.staffId)),
  ]);
  return accion ? c.json({ ok: true, accion }, 201) : c.json({ error: "La caja ya está abierta o no tienes permiso." }, 409);
});

caja.post("/caja/movimiento", async (c) => {
  const b = await cuerpo(c);
  const reason = texto(b.reason, 80);
  if (!entero(b.amount) || !reason || (b.kind !== "in" && b.kind !== "out")) {
    return c.json({ error: "Escribe un monto y un motivo." }, 400);
  }
  const amount = b.kind === "in" ? b.amount : -b.amount;
  const { accion } = await registrar(c.env.DB, [
    c.env.DB.prepare(
      `INSERT INTO cash_movements (session_id, amount, reason, created_at)
       SELECT id, ?1, ?2, ?3 FROM cash_summary WHERE closed_at IS NULL AND expected + ?1 >= 0`,
    ).bind(amount, reason, Date.now()),
  ]);
  return accion ? c.json({ ok: true, accion }, 201) : c.json({ error: "No hay suficiente efectivo o la caja está cerrada." }, 409);
});

/** Guarda lo contado. La diferencia sale de comparar con lo esperado. */
caja.post("/caja/cerrar", async (c) => {
  const { counted } = await cuerpo(c);
  if (!monto(counted)) return c.json({ error: "Escribe el efectivo contado." }, 400);
  const { accion } = await registrar(c.env.DB, [
    c.env.DB.prepare(
      `UPDATE cash_sessions SET closed_at = ?, counted_amount = ?
       WHERE closed_at IS NULL AND NOT EXISTS (SELECT 1 FROM orders WHERE status = 'open')`,
    ).bind(Date.now(), counted),
  ]);
  return accion ? c.json({ ok: true, accion }) : c.json({ error: "Quedan pedidos por cobrar o la caja ya está cerrada." }, 409);
});

/** Cobro simulado. El total se calcula aquí y un pedido no se cobra dos veces. */
caja.post("/pedidos/:id/cobro", async (c) => {
  const id = Number(c.req.param("id"));
  const { method, received } = await cuerpo(c);
  if (method !== "card" && method !== "cash") return c.json({ error: "Elige tarjeta o efectivo." }, 400);
  if (method === "cash" && !entero(received)) return c.json({ error: "Escribe cuánto efectivo recibiste." }, 400);
  const recibido = method === "cash" ? received : null;

  const db = c.env.DB;
  const { r, accion } = await registrar(db, [
    db
      .prepare(
        `INSERT INTO payments (order_id, session_id, amount, method, received, paid_at)
         SELECT o.id, s.id, o.total, ?1, ?2, ?3 FROM order_summary o JOIN cash_sessions s ON s.closed_at IS NULL
         WHERE o.id = ?4 AND o.status = 'open' AND o.pending = 0 AND o.total > 0 AND (?1 = 'card' OR ?2 >= o.total)`,
      )
      .bind(method, recibido, Date.now(), id),
    db
      .prepare("UPDATE orders SET status = 'paid' WHERE id = ?1 AND EXISTS (SELECT 1 FROM payments WHERE order_id = ?1)")
      .bind(id),
  ]);
  if (r[0]?.meta.changes) return c.json({ ok: true, accion });

  // No se cobró: buscamos el motivo para poder explicarlo.
  const [pedido, sesion] = await db.batch<{ status: string; pending: number }>([
    db.prepare("SELECT status, pending FROM order_summary WHERE id = ?").bind(id),
    db.prepare("SELECT id FROM cash_sessions WHERE closed_at IS NULL"),
  ]);
  const o = pedido?.results[0];
  if (!o) return c.json({ error: "Ese pedido no existe." }, 404);
  if (o.status !== "open") return c.json({ error: "Ese pedido ya está cerrado." }, 409);
  if (!sesion?.results.length) return c.json({ error: "Abre la caja antes de cobrar." }, 409);
  if (o.pending) return c.json({ error: "Quedan platos en cocina." }, 409);
  return c.json({ error: "El efectivo recibido no alcanza." }, 409);
});
