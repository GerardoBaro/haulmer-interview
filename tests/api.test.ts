import { beforeEach, expect, test } from "bun:test";
import { inicioDelDia } from "../server/fechas.ts";
import app from "../server/index.ts";
import { crearDB } from "./d1.ts";

const [CAMILA, COCINERO, CAJERA] = [1, 4, 5];
let DB: D1Database;
beforeEach(async () => {
  DB = crearDB();
  await post("/api/caja/abrir", { staffId: CAJERA, amount: 50000 });
});

const get = async (ruta: string): Promise<any> => (await app.request(ruta, {}, { DB })).json();
const enviar = (method: string) => (ruta: string, body: unknown = {}) =>
  app.request(ruta, { method, body: JSON.stringify(body) }, { DB });
const post = enviar("POST");
const patch = enviar("PATCH");

async function abrir(tableId: number, items: unknown[]): Promise<number> {
  const r = await post("/api/pedidos", { tableId, staffId: CAMILA, items });
  expect(r.status).toBe(201);
  return ((await r.json()) as { id: number }).id;
}
const terminarCocina = async () => post("/api/cocina/listo", { ids: (await get("/api/cocina")).map((i: any) => i.id) });

test("un pedido va de la mesa a la cocina, a la caja y al reporte", async () => {
  const id = await abrir(1, [{ dishId: 4, qty: 2, note: "sin cebolla" }, { dishId: 12, qty: 1 }]);
  expect((await get("/api/cocina"))[0]).toMatchObject({ name: "Carne mongoliana", qty: 2, note: "sin cebolla", table_name: "1" });
  expect((await post(`/api/pedidos/${id}/cobro`, { method: "card" })).status).toBe(409);
  await terminarCocina();
  expect((await post(`/api/pedidos/${id}/cobro`, { method: "card" })).status).toBe(200);
  expect(await get("/api/pedidos/abiertos")).toHaveLength(0);
  expect(await get("/api/reporte")).toMatchObject({ orders: 1, sales: 21600, card: 21600, takeaway: 0 });
  expect((await get("/api/ventas"))[0]).toMatchObject({ id, amount: 21600, waiter: "Camila" });
});

test("lo pendiente cuenta platos, no líneas", async () => {
  await abrir(1, [{ dishId: 4, qty: 2 }, { dishId: 12, qty: 1 }]);
  expect((await get("/api/pedidos/abiertos"))[0].pending).toBe(3);
});

test("cobrar dos veces no duplica la venta", async () => {
  const id = await abrir(2, [{ dishId: 8, qty: 1 }]);
  await terminarCocina();
  await post(`/api/pedidos/${id}/cobro`, { method: "card" });
  expect((await post(`/api/pedidos/${id}/cobro`, { method: "card" })).status).toBe(409);
  expect((await get("/api/reporte")).orders).toBe(1);
});

test("una mesa tiene un solo pedido abierto y puede recibir más comandas", async () => {
  const id = await abrir(3, [{ dishId: 1, qty: 1 }]);
  expect((await post("/api/pedidos", { tableId: 3, staffId: CAMILA, items: [{ dishId: 2, qty: 1 }] })).status).toBe(409);
  await post(`/api/pedidos/${id}/items`, { items: [{ dishId: 2, qty: 1 }] });
  expect(await get(`/api/pedidos/${id}`)).toMatchObject({ total: 8800, items: [{ qty: 1 }, { qty: 1 }] });
});

test("un pedido se cambia solo a una mesa libre", async () => {
  const id = await abrir(3, [{ dishId: 1, qty: 1 }]);
  await abrir(4, [{ dishId: 1, qty: 1 }]);
  expect((await post(`/api/pedidos/${id}/mesa`, { tableId: 4 })).status).toBe(409);
  expect((await post(`/api/pedidos/${id}/mesa`, { tableId: 5 })).status).toBe(200);
  expect((await get(`/api/pedidos/${id}`)).table_name).toBe("5");
});

test("un pedido para llevar necesita nombre", async () => {
  const items = [{ dishId: 8, qty: 1 }];
  expect((await post("/api/pedidos", { staffId: CAJERA, items })).status).toBe(400);
  expect((await post("/api/pedidos", { staffId: CAJERA, customer: "Ana", items })).status).toBe(201);
  expect((await get("/api/cocina"))[0]).toMatchObject({ customer: "Ana", table_name: null });
});

test("anular descuenta el plato y, si era el último, cierra el pedido", async () => {
  const id = await abrir(1, [{ dishId: 1, qty: 1 }, { dishId: 2, qty: 1 }]);
  const [a, b] = (await get(`/api/pedidos/${id}`)).items;
  await post(`/api/items/${a.id}/anular`);
  expect(await get(`/api/pedidos/${id}`)).toMatchObject({ total: 3900, status: "open" });
  await post(`/api/items/${b.id}/anular`);
  expect(await get(`/api/pedidos/${id}`)).toMatchObject({ total: 0, status: "cancelled" });
  expect((await post(`/api/items/${b.id}/anular`)).status).toBe(409);
});

test("el servidor ignora precios enviados y rechaza datos inválidos", async () => {
  const id = await abrir(4, [{ dishId: 1, qty: 1, price: 1, unit_price: 1 }]);
  expect((await get(`/api/pedidos/${id}`)).total).toBe(4900);
  for (const items of [[{ dishId: 1, qty: -1 }], [], [{ dishId: 999, qty: 1 }], "x", [null]]) {
    expect((await post(`/api/pedidos/${id}/items`, { items })).status).toBe(400);
  }
  expect((await post("/api/pedidos", { tableId: 5, staffId: COCINERO, items: [{ dishId: 1, qty: 1 }] })).status).toBe(403);
});

test("la carta cambia lo que se puede pedir, no lo ya pedido", async () => {
  const id = await abrir(1, [{ dishId: 1, qty: 1 }]);
  expect((await patch("/api/platos/1", { price: 5905 })).status).toBe(400);
  await patch("/api/platos/1", { price: 5900 });
  expect((await get(`/api/pedidos/${id}`)).total).toBe(4900);
  await patch("/api/platos/1", { available: false });
  expect((await post(`/api/pedidos/${id}/items`, { items: [{ dishId: 1, qty: 1 }] })).status).toBe(400);
  expect((await post("/api/platos", { name: "Pan al vapor", category: "Entradas", price: 2900 })).status).toBe(201);
  expect((await post("/api/platos", { name: "Pan al vapor", category: "Entradas", price: 2900 })).status).toBe(409);
});

test("la caja cuadra efectivo, movimientos y diferencia", async () => {
  const id = await abrir(1, [{ dishId: 1, qty: 1 }]);
  await terminarCocina();
  expect((await post("/api/caja/cerrar", { counted: 0 })).status).toBe(409);
  expect((await post(`/api/pedidos/${id}/cobro`, { method: "cash", received: 4000 })).status).toBe(409);
  expect((await post(`/api/pedidos/${id}/cobro`, { method: "cash", received: 5000 })).status).toBe(200);
  await post("/api/caja/movimiento", { kind: "out", amount: 10000, reason: "Compra de hielo" });
  expect((await post("/api/caja/movimiento", { kind: "out", amount: 999999, reason: "Retiro" })).status).toBe(409);
  expect((await get("/api/caja")).actual).toMatchObject({ cash: 4900, movements: -10000, expected: 44900 });
  expect((await post("/api/caja/cerrar", { counted: 44000 })).status).toBe(200);
  expect((await get("/api/caja")).cierres[0]).toMatchObject({ expected: 44900, counted_amount: 44000 });
});

test("sin caja abierta no se cobra", async () => {
  await post("/api/caja/cerrar", { counted: 50000 });
  const id = await abrir(1, [{ dishId: 1, qty: 1 }]);
  await terminarCocina();
  const r = await post(`/api/pedidos/${id}/cobro`, { method: "card" });
  expect(await r.json()).toEqual({ error: "Abre la caja antes de cobrar." });
});

test("los datos de ejemplo se pueden cargar más de una vez", async () => {
  await post("/api/demo/reiniciar");
  expect((await post("/api/demo/reiniciar")).status).toBe(200);
  expect((await get("/api/reporte")).orders).toBe(8);
  expect((await get("/api/reporte?dias=7")).timeline).toHaveLength(7);
  expect(await get("/api/pedidos/abiertos")).toHaveLength(7);
  const { cierres } = await get("/api/caja");
  expect(cierres.map((x: any) => x.counted_amount - x.expected)).toEqual([0, 0, -2000, 0, 0, 0, 0]);
});

test("el día comienza a medianoche de Chile", () => {
  // En enero Chile está en UTC-3.
  expect(inicioDelDia(Date.parse("2027-01-15T02:30:00Z"))).toBe(Date.parse("2027-01-14T03:00:00Z"));
});
