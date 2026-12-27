import { useCallback, useEffect, useState } from "react";

export type Persona = { id: number; name: string; role: string };
export type Plato = { id: number; category_es: string; category_zh: string; name_es: string; name_zh: string; price: number };
export type Mesa = {
  id: number;
  name: string;
  seats: number;
  order_id: number | null;
  opened_at: number | null;
  waiter: string | null;
  total: number;
  pending: number;
};
export type Item = { id: number; qty: number; unit_price: number; note: string; status: "pending" | "ready"; name_es: string; name_zh: string };
export type ItemCocina = {
  id: number;
  qty: number;
  note: string;
  sent_at: number;
  order_id: number;
  name_es: string;
  name_zh: string;
  table_name: string;
  waiter: string;
};
export type Resumen = {
  orders: number;
  sales: number;
  card: number;
  dishes: { name_es: string; name_zh: string; qty: number; sales: number }[];
  waiters: { name: string; orders: number; sales: number }[];
};

async function pedir<T>(ruta: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`/api${ruta}`, init);
  const data = (await r.json().catch(() => null)) as { error?: string } | null;
  if (!r.ok) throw new Error(data?.error ?? "No hay conexión con el servidor.");
  return data as T;
}

export const enviar = (ruta: string, body: unknown = {}) =>
  pedir<{ ok: true }>(ruta, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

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
    recargar();
    const t = setInterval(recargar, 2000);
    return () => clearInterval(t);
  }, [recargar]);
  return { data, error, recargar };
}
