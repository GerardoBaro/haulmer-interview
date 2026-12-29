/** Etapas de la compra de la demo. Cada una incluye las anteriores. */
const ETAPAS = ["inicio", "enviado", "confirmado", "recibido", "facturado"] as const;
export type Etapa = (typeof ETAPAS)[number];
export type Compra = { id: number; token: string };

const [CENTRAL, POLLO, ARROZ] = [1, 1, 2];

async function pedir<T>(ruta: string, body?: unknown): Promise<T> {
  const r = await fetch(`/api${ruta}`, body === undefined ? undefined : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r.json() as Promise<T>;
}

type Detalle = Compra & { delivery_date: string; items: { id: number; supply_id: number; qty: number; price: number }[] };

/** Reinicia los datos de ejemplo y deja la compra en la etapa pedida, por la misma API que usan las pantallas. */
export async function prepararDatos(etapa: Etapa) {
  await pedir("/demo/reiniciar", {});
  const hasta = ETAPAS.indexOf(etapa);
  if (hasta < 1) return;
  const manana = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(Date.now() + 86_400_000);
  const items = [
    { supplyId: POLLO, qty: 10 },
    { supplyId: ARROZ, qty: 2 },
  ];
  const { id } = await pedir<{ id: number }>("/compras", { supplierId: CENTRAL, deliveryDate: manana, items });
  const c = await pedir<Detalle>(`/compras/${id}`);
  if (hasta < 2) return;
  await pedir(`/proveedor/${c.token}`, { date: c.delivery_date, note: "", items: c.items.map((i) => ({ id: i.id, qty: i.qty, price: i.price })) });
  if (hasta < 3) return;
  const malo = (i: Detalle["items"][number]) => (i.supply_id === POLLO ? 2 : 0);
  await pedir(`/compras/${id}/recepcion`, { items: c.items.map((i) => ({ id: i.id, received: i.qty - malo(i), rejected: malo(i) })) });
  if (hasta < 4) return;
  await pedir(`/compras/${id}/factura`, {});
}

/** La compra más nueva: la que creó la demo, por la API o con el cursor. */
export async function ultimaCompra(): Promise<Compra> {
  const todas = await pedir<{ id: number }[]>("/compras");
  return pedir<Compra>(`/compras/${Math.max(...todas.map((c) => c.id))}`);
}
