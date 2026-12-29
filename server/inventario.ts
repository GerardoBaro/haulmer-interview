import { Hono } from "hono";
import { type App, cuerpo, entero, monto, texto } from "./comun.ts";
import { leerInventario, usoEsperado } from "./sugerencia.ts";

export const inventario = new Hono<App>();

const SEMANA = 7;

inventario.get("/inventario", async (c) => {
  const { insumos, historial } = await leerInventario(c.env.DB);
  return c.json(
    insumos.map((i) => {
      const diario = usoEsperado({ ...historial, uso: new Map([[i.id, sinHoy(historial.uso.get(i.id), historial.hoy)]]) }, i.id, SEMANA) / SEMANA;
      return { ...i, days_left: diario ? Math.max(0, i.stock) / diario : null };
    }),
  );
});

/** Para el promedio diario se ignora lo ya consumido hoy. */
const sinHoy = (uso: Map<number, number> | undefined, hoy: number) => new Map([...(uso ?? [])].filter(([d]) => d !== hoy));

inventario.get("/inventario/:id", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT m.id, m.kind, m.qty, m.reason, m.cost, m.created_at, d.name AS dish
     FROM stock_movements m LEFT JOIN order_items i ON i.id = m.order_item_id LEFT JOIN dishes d ON d.id = i.dish_id
     WHERE m.supply_id = ? ORDER BY m.created_at DESC, m.id DESC LIMIT 40`,
  )
    .bind(Number(c.req.param("id")))
    .all();
  return c.json(results);
});

/** Registra una pérdida conocida, con su costo al último precio pagado. No pide responsables. */
inventario.post("/inventario/:id/perdida", async (c) => {
  const b = await cuerpo(c);
  const reason = texto(b.reason, 80);
  if (!entero(b.qty) || !reason) return c.json({ error: "Escribe cuánto se perdió y elige un motivo." }, 400);
  const r = await c.env.DB.prepare(
    `INSERT INTO stock_movements (supply_id, kind, qty, reason, cost, created_at)
     SELECT id, 'loss', -?1, ?2, CAST(ROUND(1.0 * ?1 * price / pack_size) AS INTEGER), ?3 FROM supply_status WHERE id = ?4 AND stock >= ?1`,
  )
    .bind(b.qty, reason, Date.now(), Number(c.req.param("id")))
    .run();
  return r.meta.changes ? c.json({ ok: true }, 201) : c.json({ error: "Es más de lo que figura en inventario. Haz un conteo primero." }, 409);
});

/** Ajusta el inventario a lo contado. La diferencia queda como sin explicar, aparte de las pérdidas. */
inventario.post("/inventario/:id/conteo", async (c) => {
  const { counted } = await cuerpo(c);
  if (!monto(counted)) return c.json({ error: "Escribe cuánto contaste." }, 400);
  const r = await c.env.DB.prepare(
    `INSERT INTO stock_movements (supply_id, kind, qty, reason, created_at)
     SELECT id, 'count', ?1 - stock, 'Conteo', ?2 FROM supply_status WHERE id = ?3`,
  )
    .bind(counted, Date.now(), Number(c.req.param("id")))
    .run();
  return r.meta.changes ? c.json({ ok: true }, 201) : c.json({ error: "Ese insumo no existe." }, 404);
});
