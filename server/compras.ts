import { Hono } from "hono";
import { registrar } from "./acciones.ts";
import { type App, cuerpo, entero, fechaValida, monto, numeroWhatsApp, texto } from "./comun.ts";
import { diferencias, type ItemCompra } from "./diferencias.ts";
import { fechaLocal } from "./fechas.ts";
import { buscarFactura } from "./openfactura.ts";
import { leerInventario, sugerir } from "./sugerencia.ts";

export const compras = new Hono<App>();

type Compra = {
  id: number;
  supplier_id: number;
  supplier: string;
  contact: string;
  phone: string;
  token: string;
  status: "sent" | "changed" | "confirmed" | "received" | "closed" | "cancelled";
  delivery_date: string;
  confirmed_date: string | null;
  supplier_note: string;
  replied_by: "supplier" | "owner" | null;
  created_at: number;
  replied_at: number | null;
  received_at: number | null;
  invoice_number: number | null;
  invoiced_at: number | null;
  resolution: "accepted" | "claimed" | "no_invoice" | null;
  closed_at: number | null;
};

async function leerCompra(db: D1Database, id: number) {
  const compra = await db
    .prepare("SELECT p.*, s.name AS supplier, s.contact, s.phone FROM purchases p JOIN suppliers s ON s.id = p.supplier_id WHERE p.id = ?")
    .bind(id)
    .all<Compra>();
  const c = compra.results[0];
  if (!c) return null;
  const items = await db
    .prepare("SELECT i.*, s.name, s.pack FROM purchase_items i JOIN supplies s ON s.id = i.supply_id WHERE i.purchase_id = ? ORDER BY i.id")
    .bind(c.id)
    .all<ItemCompra>();
  return { ...c, items: items.results };
}

/** El token del enlace es lo único que identifica al proveedor. */
async function leerPorToken(db: D1Database, token: string) {
  const { results } = await db.prepare("SELECT id FROM purchases WHERE token = ?").bind(token).all<{ id: number }>();
  return results[0] ? leerCompra(db, results[0].id) : null;
}

/** Los proveedores, con lo que CoWorker propone pedir a cada uno. */
compras.get("/compras/sugerencias", async (c) => {
  const [{ insumos, historial }, proveedores, sinReceta] = await Promise.all([
    leerInventario(c.env.DB),
    c.env.DB.prepare("SELECT * FROM suppliers ORDER BY id").all<{ id: number; name: string; contact: string; delivery_days: number }>(),
    c.env.DB.prepare("SELECT name FROM dishes WHERE id NOT IN (SELECT dish_id FROM recipes) ORDER BY id").all<{ name: string }>(),
  ]);
  return c.json({
    suppliers: proveedores.results.map((p) => ({
      ...p,
      items: insumos.filter((i) => i.supplier_id === p.id).map((i) => sugerir(i, historial, p.delivery_days)),
    })),
    without_recipe: sinReceta.results.map((d) => d.name),
  });
});

compras.get("/compras", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT p.id, p.status, p.resolution, p.created_at, COALESCE(p.confirmed_date, p.delivery_date) AS delivery_date, s.name AS supplier,
       SUM(COALESCE(i.confirmed_qty, i.qty) * COALESCE(i.confirmed_price, i.price)) AS total
     FROM purchases p JOIN suppliers s ON s.id = p.supplier_id JOIN purchase_items i ON i.purchase_id = p.id
     GROUP BY p.id ORDER BY p.id DESC LIMIT 60`,
  ).all();
  return c.json(results);
});

compras.get("/compras/:id", async (c) => {
  const compra = await leerCompra(c.env.DB, Number(c.req.param("id")));
  if (!compra) return c.json({ error: "Ese pedido no existe." }, 404);
  return c.json({ ...compra, difference: diferencias(compra.items) });
});

/** Crea el pedido y su enlace privado. El precio de referencia es el último pagado. */
compras.post("/compras", async (c) => {
  const b = await cuerpo(c);
  const items = Array.isArray(b.items) ? (b.items as { supplyId: number; qty: number }[]) : [];
  if (!entero(b.supplierId) || !items.length || !items.every((i) => entero(i?.supplyId) && entero(i?.qty) && i.qty <= 999)) {
    return c.json({ error: "Pide al menos un insumo." }, 400);
  }
  if (!fechaValida(b.deliveryDate) || b.deliveryDate < fechaLocal(Date.now())) return c.json({ error: "Elige una fecha de entrega desde hoy." }, 400);
  if (new Set(items.map((i) => i.supplyId)).size !== items.length) return c.json({ error: "Hay un insumo repetido." }, 400);
  const db = c.env.DB;
  const json = JSON.stringify(items);
  const { results } = await db
    .prepare("SELECT COUNT(*) AS n FROM json_each(?) j JOIN supplies s ON s.id = j.value ->> 'supplyId' WHERE s.supplier_id = ?")
    .bind(json, b.supplierId)
    .all<{ n: number }>();
  if (results[0]?.n !== items.length) return c.json({ error: "Ese proveedor no vende uno de los insumos." }, 400);

  const token = crypto.randomUUID();
  const { r } = await registrar<{ id: number }>(db, [
    db
      .prepare("INSERT INTO purchases (supplier_id, token, delivery_date, created_at) VALUES (?, ?, ?, ?)")
      .bind(b.supplierId, token, b.deliveryDate, Date.now()),
    db
      .prepare(
        `INSERT INTO purchase_items (purchase_id, supply_id, qty, price)
         SELECT p.id, s.id, j.value ->> 'qty', s.price
         FROM json_each(?) j JOIN supply_status s ON s.id = j.value ->> 'supplyId' JOIN purchases p ON p.token = ? ORDER BY j.key`,
      )
      .bind(json, token),
    db.prepare("SELECT id FROM purchases WHERE token = ?").bind(token),
  ]);
  return c.json({ id: r[2]?.results[0]?.id }, 201);
});

/** Guarda la respuesta. La del proveedor queda por revisar si cambia algo; la que anota el dueño ya está aceptada. */
async function responder(db: D1Database, id: number, b: Record<string, unknown>, quien: "supplier" | "owner") {
  const compra = await leerCompra(db, id);
  if (!compra) return { error: "Ese pedido no existe.", estado: 404 as const };
  const items = Array.isArray(b.items) ? (b.items as { id: number; qty: number; price: number }[]) : [];
  const propios = new Set(compra.items.map((i) => i.id));
  const completos =
    items.length === propios.size &&
    new Set(items.map((i) => i?.id)).size === propios.size &&
    items.every((i) => propios.has(i?.id) && monto(i.qty) && i.qty <= 999 && entero(i.price) && i.price <= 10_000_000);
  if (!completos) return { error: "Revisa las cantidades y los precios.", estado: 400 as const };
  if (!items.some((i) => i.qty)) return { error: "Deja al menos un insumo con cantidad.", estado: 400 as const };
  if (!fechaValida(b.date) || b.date < fechaLocal(Date.now())) return { error: "Elige una fecha de entrega desde hoy.", estado: 400 as const };

  const igual =
    b.date === compra.delivery_date &&
    items.every((r) => compra.items.some((i) => i.id === r.id && i.qty === r.qty && i.price === r.price));
  const estado = quien === "owner" || igual ? "confirmed" : "changed";
  const { r, accion } = await registrar(db, [
    db
      .prepare(
        `UPDATE purchase_items SET confirmed_qty = j.value ->> 'qty', confirmed_price = j.value ->> 'price'
         FROM json_each(?) j WHERE purchase_items.id = j.value ->> 'id' AND purchase_id IN
           (SELECT id FROM purchases WHERE id = ? AND status IN ('sent', 'changed', 'confirmed'))`,
      )
      .bind(JSON.stringify(items), id),
    db
      .prepare(
        `UPDATE purchases SET status = ?, confirmed_date = ?, supplier_note = ?, replied_by = ?, replied_at = ?
         WHERE id = ? AND status IN ('sent', 'changed', 'confirmed')`,
      )
      .bind(estado, b.date, texto(b.note, 200), quien, Date.now(), id),
  ]);
  if (!r[1]?.meta.changes) return { error: "Este pedido ya no acepta cambios.", estado: 409 as const };
  // El proveedor no recibe la acción: corrige su respuesta desde el enlace.
  return quien === "owner" ? { ok: true as const, accion } : { ok: true as const };
}

compras.post("/compras/:id/respuesta", async (c) => {
  const r = await responder(c.env.DB, Number(c.req.param("id")), await cuerpo(c), "owner");
  return "error" in r ? c.json({ error: r.error }, r.estado) : c.json(r);
});

/** Acepta los cambios que el dueño vio. Si el proveedor respondió otra vez entremedio, hay que revisarlos de nuevo. */
compras.post("/compras/:id/aceptar", async (c) => {
  const { repliedAt } = await cuerpo(c);
  const { accion } = await registrar(c.env.DB, [
    c.env.DB
      .prepare("UPDATE purchases SET status = 'confirmed' WHERE id = ? AND status = 'changed' AND replied_at = ?")
      .bind(Number(c.req.param("id")), Number(repliedAt)),
  ]);
  return accion ? c.json({ ok: true, accion }) : c.json({ error: "La respuesta cambió. Revísala de nuevo." }, 409);
});

compras.post("/compras/:id/cancelar", async (c) => {
  const { accion } = await registrar(c.env.DB, [
    c.env.DB
      .prepare("UPDATE purchases SET status = 'cancelled' WHERE id = ? AND status IN ('sent', 'changed', 'confirmed')")
      .bind(Number(c.req.param("id"))),
  ]);
  return accion ? c.json({ ok: true, accion }) : c.json({ error: "Ese pedido ya no se puede cancelar." }, 409);
});

/** Registra lo que llegó. Solo lo que llegó bien entra al inventario. */
compras.post("/compras/:id/recepcion", async (c) => {
  const id = Number(c.req.param("id"));
  const b = await cuerpo(c);
  const db = c.env.DB;
  const compra = await leerCompra(db, id);
  if (!compra) return c.json({ error: "Ese pedido no existe." }, 404);
  const items = Array.isArray(b.items) ? (b.items as { id: number; received: number; rejected: number }[]) : [];
  const propios = new Set(compra.items.map((i) => i.id));
  const completos =
    items.length === propios.size &&
    new Set(items.map((i) => i?.id)).size === propios.size &&
    items.every((i) => propios.has(i?.id) && monto(i.received) && monto(i.rejected) && i.received <= 999 && i.rejected <= 999);
  if (!completos) return c.json({ error: "Revisa las cantidades recibidas." }, 400);

  const ahora = Date.now();
  const { r, accion } = await registrar(db, [
    db
      .prepare(
        `UPDATE purchase_items SET received_qty = j.value ->> 'received', rejected_qty = j.value ->> 'rejected'
         FROM json_each(?) j WHERE purchase_items.id = j.value ->> 'id'
         AND purchase_id IN (SELECT id FROM purchases WHERE id = ? AND status = 'confirmed')`,
      )
      .bind(JSON.stringify(items), id),
    db
      .prepare(
        `INSERT INTO stock_movements (supply_id, kind, qty, reason, purchase_item_id, created_at)
         SELECT s.id, 'purchase', i.received_qty * s.pack_size, 'Pedido ' || p.id, i.id, ?
         FROM purchase_items i JOIN purchases p ON p.id = i.purchase_id JOIN supplies s ON s.id = i.supply_id
         WHERE p.id = ? AND p.status = 'confirmed' AND i.received_qty > 0`,
      )
      .bind(ahora, id),
    db.prepare("UPDATE purchases SET status = 'received', received_at = ? WHERE id = ? AND status = 'confirmed'").bind(ahora, id),
  ]);
  return r[2]?.meta.changes ? c.json({ ok: true, accion }) : c.json({ error: "Solo se recibe un pedido confirmado, y una sola vez." }, 409);
});

/** Busca la factura en Openfactura (simulado) y la guarda junto al pedido. */
compras.post("/compras/:id/factura", async (c) => {
  const id = Number(c.req.param("id"));
  const db = c.env.DB;
  const compra = await leerCompra(db, id);
  if (!compra) return c.json({ error: "Ese pedido no existe." }, 404);
  if (compra.status !== "received") return c.json({ error: "Primero registra lo que llegó." }, 409);
  if (compra.invoice_number) return c.json({ ok: true });
  const f = await buscarFactura({
    ...compra,
    items: compra.items.map((i) => ({ id: i.id, confirmed_qty: i.confirmed_qty!, confirmed_price: i.confirmed_price! })),
  });
  const { accion } = await registrar(db, [
    // Lo que no aparece en la factura queda en cero.
    db.prepare("UPDATE purchase_items SET invoiced_qty = 0 WHERE purchase_id = ?").bind(id),
    db
      .prepare(
        `UPDATE purchase_items SET invoiced_qty = j.value ->> 'qty', invoiced_price = j.value ->> 'price'
         FROM json_each(?) j WHERE purchase_items.id = j.value ->> 'id' AND purchase_id = ?`,
      )
      .bind(JSON.stringify(f.lines), id),
    db.prepare("UPDATE purchases SET invoice_number = ?, invoiced_at = ? WHERE id = ?").bind(f.number, Date.now(), id),
  ]);
  return c.json({ ok: true, accion });
});

/** La decisión final es de una persona. Registrar un reclamo no lo envía al SII. */
compras.post("/compras/:id/cerrar", async (c) => {
  const { resolution } = await cuerpo(c);
  if (resolution !== "accepted" && resolution !== "claimed" && resolution !== "no_invoice") {
    return c.json({ error: "Elige cómo cerrar el pedido." }, 400);
  }
  const { accion } = await registrar(c.env.DB, [
    c.env.DB.prepare(
      `UPDATE purchases SET status = 'closed', resolution = ?1, closed_at = ?2
       WHERE id = ?3 AND status = 'received' AND (invoice_number IS NULL) = (?1 = 'no_invoice')`,
    ).bind(resolution, Date.now(), Number(c.req.param("id"))),
  ]);
  return accion ? c.json({ ok: true, accion }) : c.json({ error: "Ese pedido no se puede cerrar así." }, 409);
});

/** Guarda el WhatsApp del proveedor, o lo borra si llega vacío. */
compras.patch("/proveedores/:id", async (c) => {
  const { phone } = await cuerpo(c);
  const numero = phone === "" ? "" : numeroWhatsApp(phone);
  if (numero === null) return c.json({ error: "Escribe un celular chileno, o un número con + y código de país." }, 400);
  const r = await c.env.DB.prepare("UPDATE suppliers SET phone = ? WHERE id = ?").bind(numero, Number(c.req.param("id"))).run();
  return r.meta.changes ? c.json({ ok: true }) : c.json({ error: "Ese proveedor no existe." }, 404);
});

/** Lo único que ve el proveedor: este pedido. No incluye ids del restaurante, inventario ni otros proveedores. */
compras.get("/proveedor/:token", async (c) => {
  const p = await leerPorToken(c.env.DB, c.req.param("token"));
  if (!p) return c.json({ error: "Este enlace no es válido." }, 404);
  c.header("Cache-Control", "no-store");
  return c.json({
    restaurant: "Jazmín Azul",
    supplier: p.supplier,
    contact: p.contact,
    editable: ["sent", "changed", "confirmed"].includes(p.status),
    status: p.status,
    delivery_date: p.delivery_date,
    confirmed_date: p.confirmed_date,
    note: p.supplier_note,
    replied_at: p.replied_at,
    items: p.items.map(({ id, name, pack, qty, price, confirmed_qty, confirmed_price }) => ({
      id,
      name,
      pack,
      qty,
      price,
      confirmed_qty,
      confirmed_price,
    })),
  });
});

compras.post("/proveedor/:token", async (c) => {
  const p = await leerPorToken(c.env.DB, c.req.param("token"));
  if (!p) return c.json({ error: "Este enlace no es válido." }, 404);
  const r = await responder(c.env.DB, p.id, await cuerpo(c), "supplier");
  return "error" in r ? c.json({ error: r.error }, r.estado) : c.json(r);
});
