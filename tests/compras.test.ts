import { beforeEach, expect, test } from "bun:test";
import { fechaLocal } from "../server/fechas.ts";
import app from "../server/index.ts";
import { sugerir } from "../server/sugerencia.ts";
import { crearDB } from "./d1.ts";

const [CENTRAL, POLLO, ARROZ, LECHUGA] = [1, 1, 2, 6];
const HOY = fechaLocal(Date.now());
let DB: D1Database;
beforeEach(() => {
  DB = crearDB();
});

const get = async (ruta: string): Promise<any> => (await app.request(ruta, {}, { DB })).json();
const post = (ruta: string, body: unknown = {}) => app.request(ruta, { method: "POST", body: JSON.stringify(body) }, { DB });
const insumo = async (id: number) => (await get("/api/inventario")).find((i: any) => i.id === id);

async function pedir(items = [{ supplyId: POLLO, qty: 10 }, { supplyId: ARROZ, qty: 2 }]) {
  const r = await post("/api/compras", { supplierId: CENTRAL, deliveryDate: HOY, items });
  expect(r.status).toBe(201);
  return get(`/api/compras/${((await r.json()) as { id: number }).id}`);
}
const respuesta = (c: any, cambios: Record<number, object> = {}) => ({
  date: c.delivery_date,
  items: c.items.map((i: any) => ({ id: i.id, qty: i.qty, price: i.price, ...cambios[i.supply_id] })),
});
const recepcion = (c: any, cambios: Record<number, object> = {}) => ({
  items: c.items.map((i: any) => ({ id: i.id, received: i.qty, rejected: 0, ...cambios[i.supply_id] })),
});

test("del pedido al reclamo: detecta lo que faltó y el alza de precio", async () => {
  const c = await pedir();
  expect((await post(`/api/proveedor/${c.token}`, respuesta(c))).status).toBe(200);
  expect((await get(`/api/compras/${c.id}`)).status).toBe("confirmed");
  await post(`/api/compras/${c.id}/recepcion`, recepcion(c, { [POLLO]: { received: 8 } }));
  expect((await insumo(POLLO)).stock).toBe(8000);
  await post(`/api/compras/${c.id}/factura`);
  // 2 kg de pollo a $4.200 que no llegaron, más $1.500 de alza en 2 sacos de arroz.
  expect((await get(`/api/compras/${c.id}`)).difference.amount).toBe(11400);
  expect((await post(`/api/compras/${c.id}/cerrar`, { resolution: "claimed" })).status).toBe(200);
  // Al reclamar, el alza no pasa a ser el nuevo precio.
  expect((await insumo(ARROZ)).price).toBe(28000);
});

test("aceptar la factura actualiza el último precio", async () => {
  const c = await pedir();
  await post(`/api/proveedor/${c.token}`, respuesta(c));
  await post(`/api/compras/${c.id}/recepcion`, recepcion(c));
  expect((await post(`/api/compras/${c.id}/cerrar`, { resolution: "accepted" })).status).toBe(409);
  await post(`/api/compras/${c.id}/factura`);
  await post(`/api/compras/${c.id}/cerrar`, { resolution: "accepted" });
  expect((await insumo(ARROZ)).price).toBe(29500);
});

test("si el proveedor cambia algo, el dueño debe aceptar justo lo que vio", async () => {
  const c = await pedir();
  await post(`/api/proveedor/${c.token}`, respuesta(c, { [POLLO]: { qty: 6 } }));
  const visto = await get(`/api/compras/${c.id}`);
  expect(visto.status).toBe("changed");
  expect((await post(`/api/compras/${c.id}/recepcion`, recepcion(c))).status).toBe(409);
  expect((await post(`/api/compras/${c.id}/aceptar`, { repliedAt: visto.replied_at - 1 })).status).toBe(409);
  expect((await post(`/api/compras/${c.id}/aceptar`, { repliedAt: visto.replied_at })).status).toBe(200);
  expect((await insumo(POLLO)).incoming).toBe(6000);
});

test("el enlace muestra solo su pedido y se bloquea al recibir", async () => {
  const c = await pedir();
  expect((await app.request("/api/proveedor/1", {}, { DB })).status).toBe(404);
  const publico = await get(`/api/proveedor/${c.token}`);
  expect(publico.items).toHaveLength(2);
  for (const k of ["id", "token", "supplier_id"]) expect(publico).not.toHaveProperty(k);
  await post(`/api/proveedor/${c.token}`, respuesta(c));
  await post(`/api/compras/${c.id}/recepcion`, recepcion(c));
  expect((await post(`/api/proveedor/${c.token}`, respuesta(c, { [POLLO]: { qty: 1 } }))).status).toBe(409);
  expect((await get(`/api/compras/${c.id}`)).items[0].confirmed_qty).toBe(10);
});

test("un proveedor no puede tocar insumos de otro pedido", async () => {
  const [a, b] = [await pedir(), await pedir()];
  expect((await post(`/api/proveedor/${a.token}`, respuesta(b))).status).toBe(400);
  expect((await get(`/api/compras/${b.id}`)).items[0].confirmed_qty).toBeNull();
});

test("recibir dos veces no duplica el inventario y lo rechazado no entra", async () => {
  const c = await pedir();
  await post(`/api/compras/${c.id}/respuesta`, respuesta(c));
  const llegada = recepcion(c, { [POLLO]: { received: 7, rejected: 3 } });
  expect((await post(`/api/compras/${c.id}/recepcion`, llegada)).status).toBe(200);
  expect((await post(`/api/compras/${c.id}/recepcion`, llegada)).status).toBe(409);
  expect((await insumo(POLLO)).stock).toBe(7000);
});

test("rechaza pedidos inválidos", async () => {
  const base = { supplierId: CENTRAL, deliveryDate: HOY, items: [{ supplyId: POLLO, qty: 1 }] };
  for (const mal of [{ items: [] }, { items: [{ supplyId: LECHUGA, qty: 1 }] }, { deliveryDate: "2020-01-01" }, { deliveryDate: "2099-02-31" }, { items: [null] }]) {
    expect((await post("/api/compras", { ...base, ...mal })).status).toBe(400);
  }
});

test("un plato listo descuenta su receta una sola vez", async () => {
  await post(`/api/inventario/${POLLO}/conteo`, { counted: 1000 });
  await post("/api/pedidos", { tableId: 1, staffId: 1, items: [{ dishId: 5, qty: 2 }, { dishId: 20, qty: 1 }] });
  const ids = (await get("/api/cocina")).map((i: any) => i.id);
  expect((await insumo(POLLO)).stock).toBe(1000);
  expect((await post("/api/cocina/listo", { ids })).status).toBe(200);
  await post("/api/cocina/listo", { ids });
  expect((await insumo(POLLO)).stock).toBe(600);
});

test("una pérdida baja el inventario con su costo; un conteo ajusta el resto", async () => {
  await post(`/api/inventario/${LECHUGA}/conteo`, { counted: 3000 });
  expect((await post(`/api/inventario/${LECHUGA}/perdida`, { qty: 500, reason: "Se pudrió" })).status).toBe(201);
  expect((await post(`/api/inventario/${LECHUGA}/perdida`, { qty: 9000, reason: "Se pudrió" })).status).toBe(409);
  await post(`/api/inventario/${LECHUGA}/conteo`, { counted: 2200 });
  expect(await insumo(LECHUGA)).toMatchObject({ stock: 2200, losses: 1, loss_cost: 900 });
  expect((await get(`/api/inventario/${LECHUGA}`)).map((m: any) => m.qty)).toEqual([-300, -500, 3000]);
});

test("la sugerencia usa ventas si las hay, y si no repite el último pedido", () => {
  const base = { id: 1, supplier_id: 1, name: "Arroz", unit: "g", pack: "kg", pack_size: 1000, reserve: 4000, stock: 10000, incoming: 0, last_qty: 7, price: 1, losses: 0, loss_cost: 0, counted_at: null, check_days: null } as const;
  const uso = new Map(Array.from({ length: 28 }, (_, d) => [d, 6000]));
  const h = { hoy: 28, primero: 0, uso: new Map([[1, uso]]) };
  // El ejemplo de docs/03-decisiones.md: 18 + 4 − 10 = 12 kg.
  expect(sugerir(base, h, 3)).toMatchObject({ basis: "ventas", expected: 18000, qty: 12 });
  expect(sugerir({ ...base, incoming: 5000 }, h, 3).qty).toBe(7);
  expect(sugerir(base, { ...h, uso: new Map() }, 3)).toMatchObject({ basis: "ultimo", qty: 7 });
  expect(sugerir({ ...base, losses: 3 }, h, 4)).toMatchObject({ frequent_losses: true, days: 2, expected: 12000 });
});

test("la demo propone el pedido de la presentación", async () => {
  await post("/api/demo/reiniciar");
  expect((await post("/api/demo/reiniciar")).status).toBe(200);
  const { suppliers, without_recipe } = await get("/api/compras/sugerencias");
  const central = suppliers[0].items.filter((i: any) => i.qty);
  expect(central.map((i: any) => [i.name, i.qty])).toEqual([["Pollo", 10], ["Arroz", 1]]);
  expect(suppliers[1].items.find((i: any) => i.id === LECHUGA)).toMatchObject({ frequent_losses: true, qty: 3 });
  expect(without_recipe).toHaveLength(3);
  expect((await get("/api/compras")).map((c: any) => c.status)).toEqual(["changed", "confirmed", "closed", "closed", "closed"]);
  for (const i of await get("/api/inventario")) {
    expect(i.stock).toBeGreaterThanOrEqual(0);
    const inicial = (await DB.prepare("SELECT qty FROM stock_movements WHERE supply_id = ? AND reason = 'Conteo inicial'").bind(i.id).all<{ qty: number }>()).results[0]!;
    expect(inicial.qty).toBeGreaterThanOrEqual(0);
  }
});

test("el WhatsApp del proveedor se normaliza y no sale en su página", async () => {
  const c = await pedir();
  const guardar = (phone: unknown, id = CENTRAL) => app.request(`/api/proveedores/${id}`, { method: "PATCH", body: JSON.stringify({ phone }) }, { DB });
  const leer = async () => (await get(`/api/compras/${c.id}`)).phone;
  expect(c.phone).toBe("");
  for (const [escrito, guardado] of [["9 1234 5678", "56912345678"], ["+56 9 1234-5678", "56912345678"], ["56912345678", "56912345678"], ["+1 (415) 555 0100", "14155550100"]]) {
    expect((await guardar(escrito)).status).toBe(200);
    expect(await leer()).toBe(guardado);
  }
  for (const malo of ["123", "+56 2 2345 6789", "4155550100", "hola 912345678", "+", null]) expect((await guardar(malo)).status).toBe(400);
  expect((await guardar("912345678", 99)).status).toBe(404);
  expect(await get(`/api/proveedor/${c.token}`)).not.toHaveProperty("phone");
  // Reiniciar la demo conserva el número, para no escribirlo de nuevo antes de presentar.
  await post("/api/demo/reiniciar");
  expect((await get("/api/compras/sugerencias")).suppliers[0].phone).toBe("14155550100");
  expect((await guardar("")).status).toBe(200);
});
