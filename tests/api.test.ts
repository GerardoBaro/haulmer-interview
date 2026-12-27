import { beforeEach, expect, test } from "bun:test";
import { inicioDelDia } from "../server/fechas.ts";
import app from "../server/index.ts";
import { crearDB } from "./d1.ts";

let DB: D1Database;
beforeEach(() => {
  DB = crearDB();
});

const get = async (ruta: string): Promise<any> => (await app.request(ruta, {}, { DB })).json();
const post = (ruta: string, body: unknown = {}) =>
  app.request(ruta, { method: "POST", body: JSON.stringify(body) }, { DB });
const pedir = (mesa: number, items: unknown[], waiterId = 1) => post(`/api/mesas/${mesa}/items`, { waiterId, items });

test("un pedido va de la mesa a la cocina, al cobro y al resumen del dueño", async () => {
  expect((await pedir(1, [{ dishId: 4, qty: 2, note: "sin cebolla" }, { dishId: 12, qty: 1 }])).status).toBe(201);

  const cocina = await get("/api/cocina");
  expect(cocina).toHaveLength(2);
  expect(cocina[0]).toMatchObject({ name: "Carne mongoliana", qty: 2, note: "sin cebolla", table_name: "1" });

  const mesa = (await get("/api/mesas"))[0];
  expect(mesa).toMatchObject({ total: 21600, pending: 2, waiter: "Camila" });

  expect((await post(`/api/pedidos/${mesa.order_id}/cobro`, { method: "card" })).status).toBe(409);
  for (const i of cocina) await post(`/api/cocina/${i.id}/listo`);
  expect((await post(`/api/pedidos/${mesa.order_id}/cobro`, { method: "card" })).status).toBe(200);

  expect((await get("/api/mesas"))[0].order_id).toBeNull();
  expect(await get("/api/resumen")).toMatchObject({ orders: 1, sales: 21600, card: 21600 });
});

test("cobrar dos veces no duplica la venta", async () => {
  await pedir(2, [{ dishId: 8, qty: 1 }]);
  for (const i of await get("/api/cocina")) await post(`/api/cocina/${i.id}/listo`);
  const { order_id } = (await get("/api/mesas"))[1];
  await post(`/api/pedidos/${order_id}/cobro`, { method: "cash" });
  expect((await post(`/api/pedidos/${order_id}/cobro`, { method: "cash" })).status).toBe(409);
  expect((await get("/api/resumen")).orders).toBe(1);
});

test("una mesa abierta suma platos al mismo pedido", async () => {
  await pedir(3, [{ dishId: 1, qty: 1 }]);
  await pedir(3, [{ dishId: 2, qty: 1 }], 2);
  expect(await get("/api/mesas/3/items")).toHaveLength(2);
  expect((await get("/api/mesas"))[2]).toMatchObject({ total: 8800, waiter: "Camila" });
});

test("el servidor ignora precios enviados y rechaza datos inválidos", async () => {
  await pedir(4, [{ dishId: 1, qty: 1, price: 1, unit_price: 1 }]);
  expect((await get("/api/mesas"))[3].total).toBe(4900);
  expect((await pedir(4, [{ dishId: 1, qty: -1 }])).status).toBe(400);
  expect((await pedir(4, [])).status).toBe(400);
  expect((await pedir(4, [{ dishId: 999, qty: 1 }])).status).toBe(404);
  expect((await pedir(4, [{ dishId: 1, qty: 1 }], 5)).status).toBe(404);
});

test("reiniciar la demo deja cinco ventas y dos mesas abiertas", async () => {
  await post("/api/demo/reiniciar");
  await post("/api/demo/reiniciar");
  expect((await get("/api/resumen")).orders).toBe(5);
  expect((await get("/api/mesas")).filter((m: any) => m.order_id)).toHaveLength(2);
});

test("el día comienza a medianoche de Chile", () => {
  // En enero Chile está en UTC-3.
  expect(inicioDelDia(Date.parse("2027-01-15T02:30:00Z"))).toBe(Date.parse("2027-01-14T03:00:00Z"));
});
