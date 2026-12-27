import { Hono } from "hono";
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
  const r = await c.env.DB.prepare("INSERT INTO dishes (category, name, price) VALUES (?, ?, ?) ON CONFLICT DO NOTHING")
    .bind(category, name, b.price)
    .run();
  return r.meta.changes ? c.json({ ok: true }, 201) : c.json({ error: "Ya existe un plato con ese nombre." }, 409);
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
  const r = await c.env.DB.prepare(
    "UPDATE dishes SET price = COALESCE(?, price), available = COALESCE(?, available) WHERE id = ?",
  )
    .bind(b.price ?? null, b.available === undefined ? null : Number(b.available), Number(c.req.param("id")))
    .run();
  return r.meta.changes ? c.json({ ok: true }) : c.json({ error: "Ese plato no existe." }, 404);
});
