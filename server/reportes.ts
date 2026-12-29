import { type Context, Hono } from "hono";
import type { App } from "./comun.ts";
import { DIA, inicioDelDia, parteLocal } from "./fechas.ts";

export const reportes = new Hono<App>();

/** Inicio del período: hoy, o los últimos siete días contando hoy. */
const periodo = (c: Context<App>) => {
  const semana = c.req.query("dias") === "7";
  return { semana, desde: inicioDelDia(Date.now() - (semana ? 6 * DIA : 0)) };
};

reportes.get("/ventas", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT p.id AS receipt, p.amount, p.method, p.paid_at, o.id, o.table_name, o.customer, o.address, o.waiter
     FROM payments p JOIN order_summary o ON o.id = p.order_id WHERE p.paid_at >= ? ORDER BY p.paid_at DESC, p.id DESC`,
  )
    .bind(periodo(c).desde)
    .all();
  return c.json(results);
});

reportes.get("/reporte", async (c) => {
  const { semana, desde } = periodo(c);
  const db = c.env.DB;
  const [pagos, platos, categorias, garzones, anulados] = await db.batch([
    db
      .prepare(
        `SELECT p.amount, p.method, p.paid_at, o.table_id, o.address FROM payments p JOIN orders o ON o.id = p.order_id
         WHERE p.paid_at >= ? ORDER BY p.paid_at`,
      )
      .bind(desde),
    db
      .prepare(
        `SELECT d.name, SUM(i.qty) AS qty, SUM(i.qty * i.unit_price) AS sales
         FROM payments p JOIN order_items i ON i.order_id = p.order_id AND i.status <> 'cancelled' JOIN dishes d ON d.id = i.dish_id
         WHERE p.paid_at >= ? GROUP BY d.id ORDER BY sales DESC, d.id LIMIT 8`,
      )
      .bind(desde),
    db
      .prepare(
        `SELECT d.category AS name, SUM(i.qty * i.unit_price) AS sales
         FROM payments p JOIN order_items i ON i.order_id = p.order_id AND i.status <> 'cancelled' JOIN dishes d ON d.id = i.dish_id
         WHERE p.paid_at >= ? GROUP BY d.category ORDER BY sales DESC`,
      )
      .bind(desde),
    db
      .prepare(
        `SELECT s.name, COUNT(*) AS orders, SUM(p.amount) AS sales
         FROM payments p JOIN orders o ON o.id = p.order_id JOIN staff s ON s.id = o.waiter_id
         WHERE p.paid_at >= ? GROUP BY s.id ORDER BY sales DESC`,
      )
      .bind(desde),
    db
      .prepare("SELECT COALESCE(SUM(qty), 0) AS qty FROM order_items WHERE status = 'cancelled' AND sent_at >= ?")
      .bind(desde),
  ]);

  const filas = (pagos?.results ?? []) as { amount: number; method: string; paid_at: number; table_id: number | null; address: string | null }[];
  const sumar = (f: typeof filas) => f.reduce((s, p) => s + p.amount, 0);

  // Con "hoy" se agrupa por hora; con siete días, por día. Los tramos sin ventas valen cero.
  const tramos = new Map<string, number>();
  if (semana) for (let i = 6; i >= 0; i--) tramos.set(parteLocal(Date.now() - i * DIA, "dia"), 0);
  else if (filas[0]) {
    const h = (ms: number) => Number(parteLocal(ms, "hora"));
    for (let i = h(filas[0].paid_at); i <= h(Date.now()); i++) tramos.set(String(i), 0);
  }
  for (const p of filas) {
    const k = semana ? parteLocal(p.paid_at, "dia") : String(Number(parteLocal(p.paid_at, "hora")));
    tramos.set(k, (tramos.get(k) ?? 0) + p.amount);
  }

  return c.json({
    sales: sumar(filas),
    orders: filas.length,
    card: sumar(filas.filter((p) => p.method === "card")),
    takeaway: sumar(filas.filter((p) => p.table_id === null && !p.address)),
    delivery: sumar(filas.filter((p) => p.address)),
    cancelled: (anulados?.results[0] as { qty: number }).qty,
    timeline: [...tramos].map(([label, sales]) => ({ label: semana ? label : `${label} h`, sales })),
    dishes: platos?.results,
    categories: categorias?.results,
    waiters: garzones?.results,
  });
});
