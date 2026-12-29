import { Hono } from "hono";
import { registrar } from "./acciones.ts";
import { type App, cuerpo, entero, texto } from "./comun.ts";

export const carta = new Hono<App>();

const precioValido = (v: unknown): v is number => entero(v) && v % 10 === 0 && v <= 1_000_000;

/** Lo que las pantallas necesitan para armar un pedido. */
carta.get("/catalogo", async (c) => {
  const db = c.env.DB;
  const [staff, tables, dishes] = await db.batch([
    db.prepare("SELECT * FROM staff ORDER BY id"),
    db.prepare("SELECT * FROM tables ORDER BY id"),
    db.prepare("SELECT * FROM dishes ORDER BY id"),
  ]);
  return c.json({ staff: staff?.results, tables: tables?.results, dishes: dishes?.results });
});

carta.post("/platos", async (c) => {
  const b = await cuerpo(c);
  const name = texto(b.name, 60);
  const category = texto(b.category, 40);
  if (!name || !category) return c.json({ error: "Escribe el nombre y la categoría." }, 400);
  if (!precioValido(b.price)) return c.json({ error: "El precio debe ser múltiplo de $10." }, 400);
  const { accion } = await registrar(c.env.DB, [
    c.env.DB.prepare("INSERT INTO dishes (category, name, price) VALUES (?, ?, ?) ON CONFLICT DO NOTHING").bind(category, name, b.price),
  ]);
  return accion ? c.json({ ok: true, accion }, 201) : c.json({ error: "Ya existe un plato con ese nombre." }, 409);
});

/** Cambia precio o disponibilidad. Los pedidos ya enviados conservan su precio. */
carta.patch("/platos/:id", async (c) => {
  const b = await cuerpo(c);
  if (b.price !== undefined && !precioValido(b.price)) {
    return c.json({ error: "El precio debe ser múltiplo de $10." }, 400);
  }
  if (b.available !== undefined && typeof b.available !== "boolean") {
    return c.json({ error: "Disponibilidad no válida." }, 400);
  }
  const { accion } = await registrar(c.env.DB, [
    c.env.DB
      .prepare("UPDATE dishes SET price = COALESCE(?, price), available = COALESCE(?, available) WHERE id = ?")
      .bind(b.price ?? null, b.available === undefined ? null : Number(b.available), Number(c.req.param("id"))),
  ]);
  return accion ? c.json({ ok: true, accion }) : c.json({ error: "Ese plato no existe." }, 404);
});

/** Recetas con su costo al último precio pagado. Solo lectura: se cargan con los datos de ejemplo. */
carta.get("/recetas", async (c) => {
  const db = c.env.DB;
  const [platos, insumos] = await db.batch([
    db.prepare("SELECT id, category, name, price FROM dishes ORDER BY id"),
    db.prepare(
      `SELECT r.dish_id, s.name, s.unit, r.qty, 1.0 * r.qty * s.price / s.pack_size AS cost
       FROM recipes r JOIN supply_status s ON s.id = r.supply_id ORDER BY r.dish_id, cost DESC`,
    ),
  ]);
  const lineas = (insumos?.results ?? []) as { dish_id: number; name: string; unit: string; qty: number; cost: number }[];
  return c.json(
    ((platos?.results ?? []) as { id: number; category: string; name: string; price: number }[]).map((p) => {
      const items = lineas.filter((l) => l.dish_id === p.id).map((l) => ({ name: l.name, unit: l.unit, qty: l.qty, cost: Math.round(l.cost) }));
      return { ...p, net: Math.round(p.price / 1.19), cost: items.reduce((s, i) => s + i.cost, 0), items };
    }),
  );
});
