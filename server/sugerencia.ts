import { DIA, inicioDelDia } from "./fechas.ts";

const VENTANA = 28;
const DIAS_PERDIDAS = 14;
const PERDIDAS_FRECUENTES = 3;

export type Insumo = {
  id: number;
  supplier_id: number;
  name: string;
  unit: "g" | "ml" | "un";
  pack: string;
  pack_size: number;
  reserve: number;
  stock: number;
  incoming: number;
  last_qty: number;
  price: number;
  losses: number;
  loss_cost: number;
  counted_at: number | null;
};

/** Consumo por insumo y día. El día 0 es el primero de la ventana y `hoy` es el último. */
export type Historial = { hoy: number; primero: number; uso: Map<number, Map<number, number>> };

/** Insumos con su estado, sus pérdidas recientes y el consumo de las últimas cuatro semanas. */
export async function leerInventario(db: D1Database): Promise<{ insumos: Insumo[]; historial: Historial }> {
  const ahora = Date.now();
  const desde = inicioDelDia(ahora) - VENTANA * DIA;
  const [insumos, uso] = await db.batch([
    db
      .prepare(
        `SELECT s.*,
           (SELECT COUNT(*) FROM stock_movements m WHERE m.supply_id = s.id AND m.kind = 'loss' AND m.created_at >= ?1) AS losses,
           (SELECT COALESCE(SUM(m.cost), 0) FROM stock_movements m WHERE m.supply_id = s.id AND m.kind = 'loss' AND m.created_at >= ?1) AS loss_cost,
           (SELECT MAX(m.created_at) FROM stock_movements m WHERE m.supply_id = s.id AND m.kind = 'count') AS counted_at
         FROM supply_status s ORDER BY s.id`,
      )
      .bind(ahora - DIAS_PERDIDAS * DIA),
    db
      .prepare(
        `SELECT supply_id, CAST((created_at - ?1) / 86400000 AS INTEGER) AS dia, -SUM(qty) AS qty
         FROM stock_movements WHERE kind = 'use' AND created_at >= ?1 GROUP BY 1, 2`,
      )
      .bind(desde),
  ]);
  const porInsumo = new Map<number, Map<number, number>>();
  let primero = VENTANA;
  for (const f of (uso?.results ?? []) as { supply_id: number; dia: number; qty: number }[]) {
    if (!porInsumo.has(f.supply_id)) porInsumo.set(f.supply_id, new Map());
    porInsumo.get(f.supply_id)!.set(f.dia, f.qty);
    primero = Math.min(primero, f.dia);
  }
  return { insumos: (insumos?.results ?? []) as Insumo[], historial: { hoy: VENTANA, primero, uso: porInsumo } };
}

/** Consumo esperado desde ahora y por `dias` días, con el promedio de cada día de la semana. */
export function usoEsperado(h: Historial, insumo: number, dias: number): number {
  const uso = h.uso.get(insumo);
  if (!uso || h.primero >= h.hoy) return 0;
  const promedio = (es: (d: number) => boolean) => {
    let suma = 0;
    let n = 0;
    for (let d = h.primero; d < h.hoy; d++) if (es(d)) (suma += uso.get(d) ?? 0), n++;
    return n ? suma / n : null;
  };
  const general = promedio(() => true) ?? 0;
  let total = 0;
  for (let k = 0; k < dias; k++) {
    const delDia = promedio((d) => (h.hoy + k - d) % 7 === 0) ?? general;
    // De hoy solo falta lo que aún no se ha consumido.
    total += k === 0 ? Math.max(0, delDia - (uso.get(h.hoy) ?? 0)) : delDia;
  }
  return Math.round(total);
}

/**
 * Cuántos envases pedir y por qué.
 * Con recetas: consumo esperado + reserva − lo que queda − lo que viene. Sin ellas: repite el último pedido.
 */
export function sugerir(i: Insumo, h: Historial, entrega: number) {
  const frecuentes = i.losses >= PERDIDAS_FRECUENTES;
  const dias = frecuentes ? Math.ceil(entrega / 2) : entrega;
  const conVentas = h.uso.has(i.id) && h.primero < h.hoy;
  const esperado = conVentas ? usoEsperado(h, i.id, dias) : 0;
  const falta = esperado + i.reserve - Math.max(0, i.stock) - i.incoming;
  const qty = conVentas ? Math.max(0, Math.ceil(falta / i.pack_size)) : i.incoming ? 0 : i.last_qty;
  return { ...i, basis: conVentas ? ("ventas" as const) : ("ultimo" as const), days: dias, expected: esperado, frequent_losses: frecuentes, qty };
}
