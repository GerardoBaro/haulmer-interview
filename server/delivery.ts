import { Hono } from "hono";
import { registrar } from "./acciones.ts";
import { type App, cuerpo } from "./comun.ts";
import { inicioDelDia } from "./fechas.ts";

export const delivery = new Hono<App>();

/** Entregas en curso y las terminadas hoy. */
delivery.get("/delivery", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT o.*, (SELECT group_concat(i.qty || ' ' || d.name, ', ') FROM order_items i JOIN dishes d ON d.id = i.dish_id
       WHERE i.order_id = o.id AND i.status <> 'cancelled') AS detail
     FROM order_summary o
     WHERE o.address IS NOT NULL AND o.status <> 'cancelled' AND (o.delivery_status <> 'delivered' OR o.delivered_at >= ?)
     ORDER BY o.opened_at`,
  )
    .bind(inicioDelDia(Date.now()))
    .all();
  return c.json(results);
});

/** Sale a reparto cuando cocina terminó. Uber Direct es SIMULADO: en el producto aquí se pediría el viaje. */
delivery.post("/delivery/:id/despachar", async (c) => {
  const { courier } = await cuerpo(c);
  if (courier !== "own" && courier !== "uber") return c.json({ error: "Elige quién lo lleva." }, 400);
  const { accion } = await registrar(c.env.DB, [
    c.env.DB.prepare(
      `UPDATE orders SET delivery_status = 'on_way', courier = ?1, dispatched_at = ?2
       WHERE id = ?3 AND status <> 'cancelled' AND delivery_status = 'preparing'
       AND NOT EXISTS (SELECT 1 FROM order_items WHERE order_id = ?3 AND status = 'pending')`,
    ).bind(courier, Date.now(), Number(c.req.param("id"))),
  ]);
  return accion ? c.json({ ok: true, accion }) : c.json({ error: "Quedan platos en cocina o ya salió." }, 409);
});

delivery.post("/delivery/:id/entregar", async (c) => {
  const { accion } = await registrar(c.env.DB, [
    c.env.DB
      .prepare("UPDATE orders SET delivery_status = 'delivered', delivered_at = ? WHERE id = ? AND delivery_status = 'on_way'")
      .bind(Date.now(), Number(c.req.param("id"))),
  ]);
  return accion ? c.json({ ok: true, accion }) : c.json({ error: "Ese pedido no está en camino." }, 409);
});
