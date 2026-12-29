import { beforeEach, expect, test } from "bun:test";
import { fechaLocal } from "../server/fechas.ts";
import app from "../server/index.ts";
import { crearDB } from "./d1.ts";

const POLLO = 1;
let DB: D1Database;
beforeEach(async () => {
  DB = crearDB();
  await post("/api/caja/abrir", { staffId: 5, amount: 50000 });
});

const get = async (ruta: string): Promise<any> => (await app.request(ruta, {}, { DB })).json();
const enviar = (method: string) => (ruta: string, body: unknown = {}) => app.request(ruta, { method, body: JSON.stringify(body) }, { DB });
const post = enviar("POST");
/** Ejecuta una acción que debe resultar y devuelve cómo deshacerla. */
async function hacer(ruta: string, body: unknown = {}, method = "POST") {
  const r = await enviar(method)(ruta, body);
  expect(r.ok).toBe(true);
  const datos = (await r.json()) as { id: number; accion: number; low?: string[] };
  expect(datos.accion).toBeGreaterThan(0);
  return { ...datos, deshacer: async () => (await post(`/api/acciones/${datos.accion}/deshacer`)).status };
}
const stock = async (id: number) => (await get("/api/inventario")).find((i: any) => i.id === id).stock;
const abrir = (tableId: number, dishId = 5) => hacer("/api/pedidos", { tableId, staffId: 1, items: [{ dishId, qty: 1 }] });
const pendientes = async () => (await get("/api/cocina")).map((i: any) => i.id);

test("deshacer 'listo' devuelve el plato a cocina y sus insumos al inventario", async () => {
  await hacer(`/api/inventario/${POLLO}/conteo`, { counted: 2100 });
  await abrir(1);
  const listo = await hacer("/api/cocina/listo", { ids: await pendientes() });
  expect(listo.low).toEqual(["Pollo"]);
  expect(await stock(POLLO)).toBe(1900);
  expect(await listo.deshacer()).toBe(200);
  expect(await stock(POLLO)).toBe(2100);
  expect(await pendientes()).toHaveLength(1);
  expect(await listo.deshacer()).toBe(409);
});

test("no se deshace lo que otra acción ya cambió", async () => {
  const { id } = await abrir(1);
  const listo = await hacer("/api/cocina/listo", { ids: await pendientes() });
  const cobro = await hacer(`/api/pedidos/${id}/cobro`, { method: "card" });
  expect(await listo.deshacer()).toBe(409);
  // Si la acción posterior se deshace, la anterior vuelve a ser reversible.
  expect(await cobro.deshacer()).toBe(200);
  expect((await get(`/api/pedidos/${id}`)).status).toBe("open");
  expect(await listo.deshacer()).toBe(200);
});

test("deshacer un cobro falla si la mesa ya se ocupó o la caja se cerró", async () => {
  const uno = await abrir(1);
  await hacer("/api/cocina/listo", { ids: await pendientes() });
  const cobro = await hacer(`/api/pedidos/${uno.id}/cobro`, { method: "card" });
  const dos = await abrir(1);
  expect(await cobro.deshacer()).toBe(409);
  expect((await get(`/api/pedidos/${uno.id}`)).payment).not.toBeNull();
  expect(await dos.deshacer()).toBe(200);
  const cierre = await hacer("/api/caja/cerrar", { counted: 50000 });
  expect(await cobro.deshacer()).toBe(409);
  expect(await cierre.deshacer()).toBe(200);
  expect(await cobro.deshacer()).toBe(200);
});

test("se deshacen anulaciones, cambios de carta, platos nuevos, movimientos y conteos", async () => {
  const { id } = await abrir(1);
  const [item] = (await get(`/api/pedidos/${id}`)).items;
  const anular = await hacer(`/api/items/${item.id}/anular`);
  expect(await anular.deshacer()).toBe(200);
  expect(await get(`/api/pedidos/${id}`)).toMatchObject({ status: "open", total: 8900 });

  const precio = await hacer("/api/platos/1", { price: 5900 }, "PATCH");
  await precio.deshacer();
  expect((await get("/api/catalogo")).dishes[0].price).toBe(4900);

  const nuevo = await hacer("/api/platos", { name: "Pan al vapor", category: "Entradas", price: 2900 });
  const dishId = (await get("/api/catalogo")).dishes.at(-1).id;
  const pedido = await abrir(2, dishId);
  expect(await nuevo.deshacer()).toBe(409);
  await pedido.deshacer();
  expect(await nuevo.deshacer()).toBe(200);

  const retiro = await hacer("/api/caja/movimiento", { kind: "out", amount: 1000, reason: "Hielo" });
  await retiro.deshacer();
  expect((await get("/api/caja")).actual.movements).toBe(0);

  await hacer(`/api/inventario/${POLLO}/conteo`, { counted: 1000 });
  const perdida = await hacer(`/api/inventario/${POLLO}/perdida`, { qty: 100, reason: "Se pudrió" });
  const conteo = await hacer(`/api/inventario/${POLLO}/conteo`, { counted: 800 });
  expect(await perdida.deshacer()).toBe(409);
  await conteo.deshacer();
  expect(await perdida.deshacer()).toBe(200);
  expect(await stock(POLLO)).toBe(1000);
});

test("deshacer una recepción saca la mercadería; tras buscar la factura ya no se puede", async () => {
  const { id } = (await (
    await post("/api/compras", { supplierId: 1, deliveryDate: fechaLocal(Date.now()), items: [{ supplyId: POLLO, qty: 5 }] })
  ).json()) as { id: number };
  const c = await get(`/api/compras/${id}`);
  const [i] = c.items;
  const proveedor = await post(`/api/proveedor/${c.token}`, { date: c.delivery_date, items: [{ id: i.id, qty: 5, price: i.price }] });
  expect(await proveedor.json()).toEqual({ ok: true });
  const recepcion = () => hacer(`/api/compras/${id}/recepcion`, { items: [{ id: i.id, received: 5, rejected: 0 }] });
  await (await recepcion()).deshacer();
  expect(await stock(POLLO)).toBe(0);
  expect(await get(`/api/compras/${id}`)).toMatchObject({ status: "confirmed", received_at: null });
  const r = await recepcion();
  await hacer(`/api/compras/${id}/factura`);
  expect(await r.deshacer()).toBe(409);
  const cierre = await hacer(`/api/compras/${id}/cerrar`, { resolution: "accepted" });
  await cierre.deshacer();
  expect(await get(`/api/compras/${id}`)).toMatchObject({ status: "received", resolution: null });
});

test("un delivery pasa por cocina, reparto y entrega", async () => {
  const base = { staffId: 5, customer: "Ana", delivery: true, items: [{ dishId: 8, qty: 1 }] };
  expect((await post("/api/pedidos", base)).status).toBe(400);
  const { id } = await hacer("/api/pedidos", { ...base, address: "Los Jazmines 145", phone: "+56 9 0000 0101" });
  expect((await post(`/api/delivery/${id}/despachar`, { courier: "uber" })).status).toBe(409);
  await hacer("/api/cocina/listo", { ids: await pendientes() });
  expect((await post(`/api/delivery/${id}/entregar`)).status).toBe(409);
  const salida = await hacer(`/api/delivery/${id}/despachar`, { courier: "uber" });
  await salida.deshacer();
  expect((await get("/api/delivery"))[0]).toMatchObject({ delivery_status: "preparing", courier: null, detail: "1 Arroz chaufán" });
  await hacer(`/api/delivery/${id}/despachar`, { courier: "own" });
  expect((await post(`/api/pedidos/${id}/items`, { items: [{ dishId: 8, qty: 1 }] })).status).toBe(409);
  await hacer(`/api/delivery/${id}/entregar`);
  await hacer(`/api/pedidos/${id}/cobro`, { method: "card" });
  expect((await get("/api/delivery"))[0]).toMatchObject({ delivery_status: "delivered", status: "paid" });
  expect(await get("/api/reporte")).toMatchObject({ delivery: 4800, takeaway: 0 });
});

test("los datos de ejemplo se cargan solos una vez y avisan qué perecibles revisar", async () => {
  const nueva = crearDB();
  const pedir = async () => (await app.request("/api/demo", {}, { DB: nueva })).json() as Promise<{ loaded_at: number | null }>;
  const [a, b] = await Promise.all([pedir(), pedir()]);
  expect(a.loaded_at).toBeGreaterThan(0);
  expect(b).toEqual(a);
  expect(await pedir()).toEqual(a);
  const inventario = (await (await app.request("/api/inventario", {}, { DB: nueva })).json()) as any[];
  expect(inventario.filter((i) => i.check_due).map((i) => i.name)).toEqual(["Lechuga", "Camarón"]);
  // Una base con pedidos propios no se toca.
  await abrir(1);
  expect(await get("/api/demo")).toEqual({ loaded_at: null });
  expect(await get("/api/pedidos/abiertos")).toHaveLength(1);
});

test("la predicción cubre siete días y se compara con lo vendido", async () => {
  await post("/api/demo/reiniciar");
  const p = await get("/api/prediccion");
  expect(p).toMatchObject({ history_days: 28 });
  expect(p.days).toHaveLength(14);
  expect(p.days[7]).toMatchObject({ date: fechaLocal(Date.now()), sold: null });
  expect(p.error).toBeGreaterThan(0);
  expect(p.error).toBeLessThan(0.4);
  expect(p.supplies.find((s: any) => s.name === "Pollo").runs_out).not.toBeNull();
});

test("la receta muestra el costo con el último precio", async () => {
  const r = (await get("/api/recetas")).find((x: any) => x.name === "Pollo con almendras");
  expect(r.items[0]).toEqual({ name: "Pollo", unit: "g", qty: 200, cost: 840 });
  expect(r).toMatchObject({ net: 7479, cost: 968 });
});
