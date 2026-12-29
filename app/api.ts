import { useCallback, useEffect, useState } from "react";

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
  waiter: string;
  total: number;
  pending: number;
};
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
  cancelled: number;
  timeline: { label: string; sales: number }[];
  dishes: { name: string; qty: number; sales: number }[];
  categories: { name: string; sales: number }[];
  waiters: { name: string; orders: number; sales: number }[];
};

async function pedir<T>(ruta: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`/api${ruta}`, init).catch(() => null);
  const data = (await r?.json().catch(() => null)) as { error?: string } | null;
  if (!r?.ok) throw new Error(data?.error ?? "No hay conexión con el servidor.");
  return data as T;
}

export const enviar = <T = { ok: true }>(ruta: string, body: unknown = {}, method = "POST") =>
  pedir<T>(ruta, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

/** Lee una ruta y la vuelve a consultar cada 2 segundos, para que las pantallas se vean entre sí. */
export function useDatos<T>(ruta: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const recargar = useCallback(async () => {
    try {
      setData(await pedir<T>(ruta));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [ruta]);
  useEffect(() => {
    let vigente = true;
    const leer = () =>
      pedir<T>(ruta).then(
        (d) => vigente && (setData(d), setError("")),
        (e: Error) => vigente && setError(e.message),
      );
    leer();
    const t = setInterval(leer, 2000);
    return () => {
      vigente = false;
      clearInterval(t);
    };
  }, [ruta]);
  return { data, error, recargar };
}

/** Ejecuta una acción mostrando su error y evitando el doble clic. */
export function useAccion() {
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState("");
  const ejecutar = async (accion: () => Promise<unknown>) => {
    setOcupado(true);
    setFallo("");
    try {
      await accion();
      return true;
    } catch (e) {
      setFallo((e as Error).message);
      return false;
    } finally {
      setOcupado(false);
    }
  };
  return { ocupado, fallo, ejecutar };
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
export type InsumoInventario = Insumo & { days_left: number | null };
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
  supplier: string;
  contact: string;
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
