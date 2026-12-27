import { Hono } from "hono";
import { inicioDelDia } from "./fechas.ts";
import { reiniciarDemo } from "./demo.ts";

type Comanda = { waiterId: number; items: { dishId: number; qty: number; note?: string }[] };
type App = { Bindings: { DB: D1Database } };

const app = new Hono<App>();

const entero = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;

app.get("/api/catalogo", async (c) => {
  const [staff, dishes] = await c.env.DB.batch([
    c.env.DB.prepare("SELECT * FROM staff ORDER BY id"),
    c.env.DB.prepare("SELECT * FROM dishes ORDER BY id"),
  ]);
  return c.json({ staff: staff!.results, dishes: dishes!.results });
});

/** Mesas con su pedido abierto, si lo tienen. */
app.get("/api/mesas", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT t.id, t.name, t.seats, o.id AS order_id, o.opened_at, s.name AS waiter,
       COALESCE(SUM(i.qty * i.unit_price), 0) AS total,
       COALESCE(SUM(i.status = 'pending'), 0) AS pending
     FROM tables t
     LEFT JOIN orders o ON o.table_id = t.id AND o.status = 'open'
     LEFT JOIN staff s ON s.id = o.waiter_id
     LEFT JOIN order_items i ON i.order_id = o.id
     GROUP BY t.id ORDER BY t.id`,
  ).all();
  return c.json(results);
});

app.get("/api/mesas/:id/items", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT i.id, i.qty, i.unit_price, i.note, i.status, d.name_es, d.name_zh
     FROM order_items i
     JOIN orders o ON o.id = i.order_id AND o.status = 'open'
     JOIN dishes d ON d.id = i.dish_id
     WHERE o.table_id = ? ORDER BY i.id`,
  )
    .bind(Number(c.req.param("id")))
    .all();
  return c.json(results);
});

/** Envía platos a cocina. Abre el pedido si la mesa estaba libre. */
app.post("/api/mesas/:id/items", async (c) => {
  const tableId = Number(c.req.param("id"));
  const body = await c.req.json<Comanda>().catch(() => null);
  const items = body?.items;
  if (
    !entero(tableId) ||
    !entero(body?.waiterId) ||
    !Array.isArray(items) ||
    !items.length ||
    !items.every((i) => entero(i?.dishId) && entero(i?.qty) && i.qty <= 99)
  )
    return c.json({ error: "Elige un garzón y al menos un plato." }, 400);

  const db = c.env.DB;
  const ids = [...new Set(items.map((i) => i.dishId))];
  const [garzon, mesa, platos] = await db.batch<{ n: number }>([
    db.prepare("SELECT COUNT(*) AS n FROM staff WHERE id = ? AND role = 'garzon'").bind(body.waiterId),
    db.prepare("SELECT COUNT(*) AS n FROM tables WHERE id = ?").bind(tableId),
    db.prepare("SELECT COUNT(*) AS n FROM dishes WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)),
  ]);
  if (!garzon!.results[0]!.n || !mesa!.results[0]!.n || platos!.results[0]!.n !== ids.length) {
    return c.json({ error: "La mesa, el garzón o un plato no existe." }, 404);
  }

  const ahora = Date.now();
  // batch() es una transacción. El precio sale de la carta, nunca del cliente.
  await db.batch([
    db
      .prepare("INSERT INTO orders (table_id, waiter_id, opened_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING")
      .bind(tableId, body.waiterId, ahora),
    ...items.map((i) =>
      db
        .prepare(
          `INSERT INTO order_items (order_id, dish_id, qty, unit_price, note, sent_at)
           SELECT o.id, d.id, ?, d.price, ?, ? FROM orders o, dishes d
           WHERE o.table_id = ? AND o.status = 'open' AND d.id = ?`,
        )
        .bind(i.qty, String(i.note ?? "").trim().slice(0, 120), ahora, tableId, i.dishId),
    ),
  ]);
  return c.json({ ok: true }, 201);
});

app.get("/api/cocina", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT i.id, i.qty, i.note, i.sent_at, i.order_id, d.name_es, d.name_zh, t.name AS table_name, s.name AS waiter
     FROM order_items i
     JOIN orders o ON o.id = i.order_id
     JOIN dishes d ON d.id = i.dish_id
     JOIN tables t ON t.id = o.table_id
     JOIN staff s ON s.id = o.waiter_id
     WHERE i.status = 'pending' ORDER BY i.sent_at, i.id`,
  ).all();
  return c.json(results);
});

app.post("/api/cocina/:id/listo", async (c) => {
  const r = await c.env.DB.prepare("UPDATE order_items SET status = 'ready' WHERE id = ?")
    .bind(Number(c.req.param("id")))
    .run();
  return r.meta.changes ? c.json({ ok: true }) : c.json({ error: "Ese plato ya no existe." }, 404);
});

/** Cobro simulado. El total se calcula aquí y un pedido no se cobra dos veces. */
app.post("/api/pedidos/:id/cobro", async (c) => {
  const orderId = Number(c.req.param("id"));
  const method = (await c.req.json<{ method?: string }>().catch(() => null))?.method;
  if (method !== "card" && method !== "cash") return c.json({ error: "Elige tarjeta o efectivo." }, 400);

  const db = c.env.DB;
  const [pago] = await db.batch([
    db
      .prepare(
        `INSERT INTO payments (order_id, amount, method, paid_at)
         SELECT o.id, SUM(i.qty * i.unit_price), ?, ?
         FROM orders o JOIN order_items i ON i.order_id = o.id
         WHERE o.id = ? AND o.status = 'open'
         GROUP BY o.id HAVING SUM(i.status = 'pending') = 0`,
      )
      .bind(method, Date.now(), orderId),
    db
      .prepare("UPDATE orders SET status = 'paid' WHERE id = ?1 AND EXISTS (SELECT 1 FROM payments WHERE order_id = ?1)")
      .bind(orderId),
  ]);
  if (!pago!.meta.changes) {
    return c.json({ error: "No se puede cobrar: ya está pagado o quedan platos en cocina." }, 409);
  }
  return c.json({ ok: true });
});

/** Ventas de hoy en hora de Chile, por plato y por garzón. */
app.get("/api/resumen", async (c) => {
  const desde = inicioDelDia(Date.now());
  const db = c.env.DB;
  const [total, platos, garzones] = await db.batch([
    db
      .prepare(
        `SELECT COUNT(*) AS orders, COALESCE(SUM(amount), 0) AS sales,
           COALESCE(SUM(CASE WHEN method = 'card' THEN amount END), 0) AS card
         FROM payments WHERE paid_at >= ?`,
      )
      .bind(desde),
    db
      .prepare(
        `SELECT d.name_es, d.name_zh, SUM(i.qty) AS qty, SUM(i.qty * i.unit_price) AS sales
         FROM payments p JOIN order_items i ON i.order_id = p.order_id JOIN dishes d ON d.id = i.dish_id
         WHERE p.paid_at >= ? GROUP BY d.id ORDER BY qty DESC, d.id`,
      )
      .bind(desde),
    db
      .prepare(
        `SELECT s.name, COUNT(*) AS orders, SUM(p.amount) AS sales
         FROM payments p JOIN orders o ON o.id = p.order_id JOIN staff s ON s.id = o.waiter_id
         WHERE p.paid_at >= ? GROUP BY s.id ORDER BY sales DESC`,
      )
      .bind(desde),
  ]);
  return c.json({ ...(total!.results[0] as object), dishes: platos!.results, waiters: garzones!.results });
});

app.post("/api/demo/reiniciar", async (c) => {
  await reiniciarDemo(c.env.DB);
  return c.json({ ok: true });
});

app.notFound((c) => c.json({ error: "Ruta no encontrada." }, 404));
app.onError((e, c) => {
  console.error(e);
  return c.json({ error: "Algo falló en el servidor. Intenta de nuevo." }, 500);
});

export default app;
