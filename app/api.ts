import { useEffect, useState } from "react";

export type Rol = "garzon" | "cocina" | "caja" | "dueno";
export type Persona = { id: number; name: string; role: Rol };
export type Mesa = { id: number; name: string; zone: string; seats: number };
export type Plato = { id: number; category: string; name: string; price: number; available: 0 | 1 };
export type Catalogo = { staff: Persona[]; tables: Mesa[]; dishes: Plato[] };

export type Pedido = {
  id: number;
  table_id: number | null;
  table_name: string | null;
  customer: string;
  guests: number;
  status: "open" | "paid" | "cancelled";
  opened_at: number;
  /** Solo si es delivery. */
  address: string | null;
  phone: string;
  delivery_status: "preparing" | "on_way" | "delivered" | null;
  courier: "own" | "uber" | null;
  dispatched_at: number | null;
  delivered_at: number | null;
  waiter: string;
  total: number;
  pending: number;
};
export type Entrega = Pedido & { detail: string };
export type Item = { id: number; qty: number; unit_price: number; note: string; status: "pending" | "ready" | "cancelled"; name: string };
export type Pago = { id: number; amount: number; method: "card" | "cash"; received: number | null; paid_at: number };
export type PedidoCompleto = Pedido & { items: Item[]; payment: Pago | null };
export type ItemCocina = {
  id: number;
  qty: number;
  note: string;
  sent_at: number;
  order_id: number;
  name: string;
  table_name: string | null;
  customer: string;
  address: string | null;
  waiter: string;
};
export type Venta = {
  receipt: number;
  id: number;
  amount: number;
  method: "card" | "cash";
  paid_at: number;
  table_name: string | null;
  customer: string;
  address: string | null;
  waiter: string;
};
export type Turno = {
  id: number;
  staff: string;
  opened_at: number;
  opening_amount: number;
  closed_at: number | null;
  counted_amount: number | null;
  cash: number;
  card: number;
  movements: number;
  expected: number;
};
export type EstadoCaja = {
  actual: Turno | null;
  movimientos: { id: number; amount: number; reason: string; created_at: number }[];
  cierres: Turno[];
};
export type Reporte = {
  sales: number;
  orders: number;
  card: number;
  takeaway: number;
  delivery: number;
  cancelled: number;
  timeline: { label: string; sales: number }[];
  dishes: { name: string; qty: number; sales: number }[];
  categories: { name: string; sales: number }[];
  waiters: { name: string; orders: number; sales: number }[];
};

export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    readonly estado = 0,
  ) {
    super(mensaje);
  }
}

async function pedir<T>(ruta: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`/api${ruta}`, init).catch(() => null);
  const data = (await r?.json().catch(() => null)) as { error?: string } | null;
  if (!r?.ok) throw new ErrorApi(data?.error ?? "No hay conexión con el servidor.", r?.status);
  return data as T;
}

const lectores = new Set<() => Promise<void>>();

/** Lo que responde una acción. Con `accion` se puede deshacer. */
export type Hecho = { accion?: number | null };

/** Ejecuta un cambio y espera a que las pantallas abiertas lo lean. */
export async function enviar<T = Hecho>(ruta: string, body: unknown = {}, method = "POST"): Promise<T> {
  const r = await pedir<T>(ruta, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  await Promise.all([...lectores].map((leer) => leer()));
  return r;
}

export const leerDemo = () => pedir<{ loaded_at: number | null }>("/demo");

/** Lee una ruta y la vuelve a consultar cada 2 segundos, para que las pantallas se vean entre sí. Con null no lee. */
export function useDatos<T>(ruta: string | null) {
  const [estado, setEstado] = useState<{ ruta: string | null; data?: T; error: string }>({ ruta, error: "" });
  useEffect(() => {
    if (ruta === null) return;
    let vigente = true;
    let pedidos = 0;
    let aplicado = 0;
    const leer = async () => {
      const n = ++pedidos;
      // Una respuesta lenta no pisa a otra más nueva.
      const aplicar = (cambio: (previo?: T) => { data?: T; error: string }) => {
        if (!vigente || n < aplicado) return;
        aplicado = n;
        setEstado((e) => ({ ruta, ...cambio(e.ruta === ruta ? e.data : undefined) }));
      };
      try {
        const data = await pedir<T>(ruta);
        aplicar(() => ({ data, error: "" }));
      } catch (e) {
        const { message, estado: codigo } = e as ErrorApi;
        // Si ya no existe, no se sigue mostrando. Si falló la conexión, queda lo último que se vio.
        aplicar((data) => ({ data: codigo === 404 ? undefined : data, error: message }));
      }
    };
    leer();
    lectores.add(leer);
    const t = setInterval(leer, 2000);
    return () => {
      vigente = false;
      lectores.delete(leer);
      clearInterval(t);
    };
  }, [ruta]);
  return estado.ruta === ruta ? { data: estado.data, error: estado.error } : { data: undefined, error: "" };
}

export type Unidad = "g" | "ml" | "un";
export type Insumo = {
  id: number;
  supplier_id: number;
  name: string;
  unit: Unidad;
  pack: string;
  pack_size: number;
  reserve: number;
  stock: number;
  incoming: number;
  price: number;
  losses: number;
  loss_cost: number;
  counted_at: number | null;
};
export type InsumoInventario = Insumo & {
  days_left: number | null;
  /** Cada cuántos días se revisa. null si no es perecible. */
  check_days: number | null;
  days_since_count: number | null;
  check_due: boolean;
};
export type Sugerencia = Insumo & { basis: "ventas" | "ultimo"; days: number; expected: number; frequent_losses: boolean; qty: number };
export type Proveedor = { id: number; name: string; contact: string; delivery_days: number; items: Sugerencia[] };
export type Sugerencias = { suppliers: Proveedor[]; without_recipe: string[] };
export type Movimiento = {
  id: number;
  kind: "use" | "purchase" | "loss" | "count";
  qty: number;
  reason: string;
  cost: number | null;
  created_at: number;
  dish: string | null;
};

export type EstadoCompra = "sent" | "changed" | "confirmed" | "received" | "closed" | "cancelled";
export type Resolucion = "accepted" | "claimed" | "no_invoice";
export type CompraResumen = {
  id: number;
  status: EstadoCompra;
  resolution: Resolucion | null;
  created_at: number;
  delivery_date: string;
  supplier: string;
  total: number;
};
/** Cantidades en envases y precios por envase, sin IVA. */
export type ItemPedido = {
  id: number;
  name: string;
  pack: string;
  qty: number;
  price: number;
  confirmed_qty: number | null;
  confirmed_price: number | null;
};
export type ItemCompra = ItemPedido & {
  received_qty: number | null;
  rejected_qty: number | null;
  invoiced_qty: number | null;
  invoiced_price: number | null;
};
export type Compra = {
  id: number;
  supplier_id: number;
  supplier: string;
  contact: string;
  /** WhatsApp del proveedor, solo dígitos. Vacío si no se ha guardado. */
  phone: string;
  token: string;
  status: EstadoCompra;
  delivery_date: string;
  confirmed_date: string | null;
  supplier_note: string;
  replied_by: "supplier" | "owner" | null;
  replied_at: number | null;
  invoice_number: number | null;
  invoiced_at: number | null;
  resolution: Resolucion | null;
  items: ItemCompra[];
  difference: { lines: { id: number; qty: number; price: number; amount: number }[]; amount: number };
};
export type PedidoProveedor = {
  restaurant: string;
  supplier: string;
  contact: string;
  editable: boolean;
  status: EstadoCompra;
  delivery_date: string;
  confirmed_date: string | null;
  note: string;
  replied_at: number | null;
  items: ItemPedido[];
};

export type Receta = {
  id: number;
  category: string;
  name: string;
  price: number;
  /** Precio sin IVA, para compararlo con el costo. */
  net: number;
  cost: number;
  items: { name: string; unit: Unidad; qty: number; cost: number }[];
};

export type Prediccion = {
  history_days: number;
  /** Desvío de la última semana sobre lo vendido, entre 0 y 1. */
  error: number | null;
  days: { date: string; sold: number | null; expected: number | null }[];
  dishes: { id: number; name: string; recipe: 0 | 1; days: number[]; total: number }[];
  supplies: { id: number; supplier_id: number; name: string; unit: Unidad; need: number; stock: number; incoming: number; runs_out: string | null }[];
};
