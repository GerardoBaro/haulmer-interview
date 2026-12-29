import { Hono } from "hono";
import { registrar } from "./acciones.ts";
import { type App, cuerpo, entero, texto } from "./comun.ts";

export const pedidos = new Hono<App>();

type Linea = { dishId: number; qty: number; note: string };

/** Valida las líneas de una comanda y suma los platos no disponibles como error. */
async function leerLineas(db: D1Database, valor: unknown): Promise<{ lineas: string } | { error: string }> {
  if (!Array.isArray(valor) || !valor.length || valor.length > 100) return { error: "Agrega al menos un plato." };
  const lineas: Linea[] = [];
  for (const i of valor) {
    if (!entero(i?.dishId) || !entero(i?.qty) || i.qty > 99) return { error: "Hay una cantidad no válida." };
    lineas.push({ dishId: i.dishId, qty: i.qty, note: texto(i.note, 120) });
  }
  const json = JSON.stringify(lineas);
  const { results } = await db
    .prepare(
      `SELECT d.name FROM json_each(?) j LEFT JOIN dishes d ON d.id = j.value ->> 'dishId'
       WHERE d.id IS NULL OR d.available = 0`,
    )
    .bind(json)
    .all<{ name: string | null }>();
  if (results.length) return { error: `No disponible: ${results.map((r) => r.name ?? "plato desconocido").join(", ")}.` };
  return { lineas: json };
}

pedidos.get("/pedidos/abiertos", async (c) => {
  const { results } = await c.env.DB.prepare("SELECT * FROM order_summary WHERE status = 'open' ORDER BY opened_at").all();
  return c.json(results);
});

pedidos.get("/pedidos/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const db = c.env.DB;
  const [pedido, items, pago] = await db.batch([
    db.prepare("SELECT * FROM order_summary WHERE id = ?").bind(id),
    db
      .prepare(
        `SELECT i.id, i.qty, i.unit_price, i.note, i.status, d.name
         FROM order_items i JOIN dishes d ON d.id = i.dish_id WHERE i.order_id = ? ORDER BY i.id`,
      )
      .bind(id),
    db.prepare("SELECT id, amount, method, received, paid_at FROM payments WHERE order_id = ?").bind(id),
  ]);
  const o = pedido?.results[0];
  if (!o) return c.json({ error: "Ese pedido no existe." }, 404);
  return c.json({ ...o, items: items?.results, payment: pago?.results[0] ?? null });
});

/** Abre un pedido, de mesa o para llevar, con su primera comanda. */
pedidos.post("/pedidos", async (c) => {
  const b = await cuerpo(c);
  const db = c.env.DB;
  const tableId = b.tableId ?? null;
  const customer = texto(b.customer, 60);
  const guests = b.guests ?? 1;
  const address = tableId === null ? texto(b.address, 120) : "";
  const phone = address ? texto(b.phone, 20) : "";
  if (tableId === null && !customer) return c.json({ error: "Escribe el nombre del cliente." }, 400);
  if (b.delivery && (!address || !/\d{8}/.test(phone.replace(/\D/g, "")))) return c.json({ error: "Escribe la dirección y un teléfono." }, 400);
  if (!entero(guests) || guests > 50) return c.json({ error: "Número de personas no válido." }, 400);

  const [persona, mesa] = await Promise.all([
    db.prepare("SELECT id FROM staff WHERE id = ? AND role <> 'cocina'").bind(Number(b.staffId)).all(),
    db.prepare("SELECT id FROM tables WHERE id = ?").bind(Number(tableId)).all(),
  ]);
  if (!persona.results.length) return c.json({ error: "Esa persona no puede tomar pedidos." }, 403);
  if (tableId !== null && !mesa.results.length) return c.json({ error: "Esa mesa no existe." }, 404);
  const r = await leerLineas(db, b.items);
  if ("error" in r) return c.json(r, 400);

  const ahora = Date.now();
  try {
    // batch() es una transacción: el pedido con el id más alto es el recién creado.
    const { r: filas, accion } = await registrar<{ id: number }>(db, [
      db
        .prepare("INSERT INTO orders (table_id, customer, guests, waiter_id, opened_at, address, phone, delivery_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(tableId, customer, guests, b.staffId, ahora, address || null, phone, address ? "preparing" : null),
      db
        .prepare(
          `INSERT INTO order_items (order_id, dish_id, qty, unit_price, note, sent_at)
           SELECT (SELECT MAX(id) FROM orders), d.id, j.value ->> 'qty', d.price, j.value ->> 'note', ?
           FROM json_each(?) j JOIN dishes d ON d.id = j.value ->> 'dishId' ORDER BY j.key`,
        )
        .bind(ahora, r.lineas),
      db.prepare("SELECT MAX(id) AS id FROM orders"),
    ]);
    return c.json({ id: filas[2]?.results[0]?.id, accion }, 201);
  } catch (e) {
    if (String(e).includes("UNIQUE")) return c.json({ error: "Esa mesa ya tiene un pedido abierto." }, 409);
    throw e;
  }
});

/** Suma otra comanda a un pedido abierto. */
pedidos.post("/pedidos/:id/items", async (c) => {
  const r = await leerLineas(c.env.DB, (await cuerpo(c)).items);
  if ("error" in r) return c.json(r, 400);
  const { accion } = await registrar(c.env.DB, [
    c.env.DB.prepare(
      `INSERT INTO order_items (order_id, dish_id, qty, unit_price, note, sent_at)
       SELECT o.id, d.id, j.value ->> 'qty', d.price, j.value ->> 'note', ?
       FROM json_each(?) j JOIN dishes d ON d.id = j.value ->> 'dishId' JOIN orders o
       WHERE o.id = ? AND o.status = 'open' AND o.delivery_status IS NOT 'on_way' AND o.delivery_status IS NOT 'delivered' ORDER BY j.key`,
    ).bind(Date.now(), r.lineas, Number(c.req.param("id"))),
  ]);
  return accion ? c.json({ ok: true, accion }, 201) : c.json({ error: "Ese pedido ya no acepta más platos." }, 409);
});

pedidos.post("/pedidos/:id/mesa", async (c) => {
  const { tableId } = await cuerpo(c);
  try {
    const { accion } = await registrar(c.env.DB, [
      c.env.DB.prepare(
        `UPDATE orders SET table_id = ?1
         WHERE id = ?2 AND status = 'open' AND table_id IS NOT NULL AND EXISTS (SELECT 1 FROM tables WHERE id = ?1)`,
      ).bind(Number(tableId), Number(c.req.param("id"))),
    ]);
    return accion ? c.json({ ok: true, accion }) : c.json({ error: "No se pudo cambiar la mesa." }, 409);
  } catch (e) {
    if (String(e).includes("UNIQUE")) return c.json({ error: "Esa mesa ya está ocupada." }, 409);
    throw e;
  }
});

/** Anula un plato que cocina todavía no termina. Si no queda ninguno, anula el pedido. */
pedidos.post("/items/:id/anular", async (c) => {
  const id = Number(c.req.param("id"));
  const db = c.env.DB;
  const { accion } = await registrar(db, [
    db
      .prepare(
        `UPDATE order_items SET status = 'cancelled' WHERE id = ? AND status = 'pending'
         AND order_id IN (SELECT id FROM orders WHERE status = 'open')`,
      )
      .bind(id),
    db
      .prepare(
        `UPDATE orders SET status = 'cancelled'
         WHERE id = (SELECT order_id FROM order_items WHERE id = ?) AND status = 'open'
         AND NOT EXISTS (SELECT 1 FROM order_items WHERE order_id = orders.id AND status <> 'cancelled')`,
      )
      .bind(id),
  ]);
  return accion ? c.json({ ok: true, accion }) : c.json({ error: "Ese plato ya salió de cocina o fue anulado." }, 409);
});

pedidos.get("/cocina", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT i.id, i.qty, i.note, i.sent_at, i.order_id, d.name, t.name AS table_name, o.customer, o.address, s.name AS waiter
     FROM order_items i
     JOIN orders o ON o.id = i.order_id
     JOIN dishes d ON d.id = i.dish_id
     JOIN staff s ON s.id = o.waiter_id
     LEFT JOIN tables t ON t.id = o.table_id
     WHERE i.status = 'pending' ORDER BY i.sent_at, i.id`,
  ).all();
  return c.json(results);
});

/** Marca listos uno o varios platos y descuenta sus insumos. Un plato sin receta no descuenta nada. */
pedidos.post("/cocina/listo", async (c) => {
  const { ids } = await cuerpo(c);
  if (!Array.isArray(ids) || !ids.length || !ids.every(entero)) return c.json({ error: "Elige un plato." }, 400);
  const json = JSON.stringify(ids);
  const db = c.env.DB;
  const { accion } = await registrar(db, [
    db
      .prepare(
        `INSERT INTO stock_movements (supply_id, kind, qty, order_item_id, created_at)
         SELECT r.supply_id, 'use', -r.qty * i.qty, i.id, ? FROM order_items i JOIN recipes r ON r.dish_id = i.dish_id
         WHERE i.status = 'pending' AND i.id IN (SELECT value FROM json_each(?))`,
      )
      .bind(Date.now(), json),
    db
      .prepare("UPDATE order_items SET status = 'ready' WHERE status = 'pending' AND id IN (SELECT value FROM json_each(?))")
      .bind(json),
  ]);
  if (!accion) return c.json({ error: "Esos platos ya no están pendientes." }, 409);
  // Insumos que cruzaron su reserva con estos platos, para avisar en el momento.
  const { results } = await db
    .prepare(
      `SELECT s.name FROM supply_status s
       JOIN (SELECT supply_id, -SUM(qty) AS qty FROM stock_movements WHERE order_item_id IN (SELECT value FROM json_each(?)) GROUP BY 1) u ON u.supply_id = s.id
       WHERE s.stock < s.reserve AND s.stock + u.qty >= s.reserve`,
    )
    .bind(json)
    .all<{ name: string }>();
  return c.json({ ok: true, accion, low: results.map((s) => s.name) });
});
