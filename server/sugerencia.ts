import { DIA, inicioDelDia } from "./fechas.ts";

export const VENTANA = 28;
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
  /** Cada cuántos días se revisa. null si no es perecible. */
  check_days: number | null;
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
        `SELECT s.*, x.check_days,
           (SELECT COUNT(*) FROM stock_movements m WHERE m.supply_id = s.id AND m.kind = 'loss' AND m.created_at >= ?1) AS losses,
           (SELECT COALESCE(SUM(m.cost), 0) FROM stock_movements m WHERE m.supply_id = s.id AND m.kind = 'loss' AND m.created_at >= ?1) AS loss_cost,
           (SELECT MAX(m.created_at) FROM stock_movements m WHERE m.supply_id = s.id AND m.kind = 'count') AS counted_at
         FROM supply_status s JOIN supplies x ON x.id = s.id ORDER BY s.id`,
      )
      .bind(ahora - DIAS_PERDIDAS * DIA),
    db
      .prepare(
        `SELECT supply_id AS id, CAST((created_at - ?1) / 86400000 AS INTEGER) AS dia, -SUM(qty) AS qty
         FROM stock_movements WHERE kind = 'use' AND created_at >= ?1 GROUP BY 1, 2`,
      )
      .bind(desde),
  ]);
  return { insumos: (insumos?.results ?? []) as Insumo[], historial: armarHistorial((uso?.results ?? []) as FilaUso[]) };
}

export type FilaUso = { id: number; dia: number; qty: number };

export function armarHistorial(filas: FilaUso[]): Historial {
  const uso = new Map<number, Map<number, number>>();
  let primero = VENTANA;
  for (const f of filas) {
    if (!uso.has(f.id)) uso.set(f.id, new Map());
    uso.get(f.id)!.set(f.dia, f.qty);
    primero = Math.min(primero, f.dia);
  }
  return { hoy: VENTANA, primero, uso };
}

/** Lo esperado para un día: el promedio de ese día de la semana, solo con datos anteriores a `hasta`. */
export function esperadoEn(h: Historial, id: number, dia: number, hasta = h.hoy): number {
  const uso = h.uso.get(id);
  if (!uso || h.primero >= hasta) return 0;
  const promedio = (es: (d: number) => boolean) => {
    let suma = 0;
    let n = 0;
    for (let d = h.primero; d < hasta; d++) {
      if (!es(d)) continue;
      suma += uso.get(d) ?? 0;
      n++;
    }
    return n ? suma / n : null;
  };
  return promedio((d) => (dia - d) % 7 === 0) ?? promedio(() => true) ?? 0;
}

/** Consumo esperado desde ahora y por `dias` días, con el promedio de cada día de la semana. */
export function usoEsperado(h: Historial, insumo: number, dias: number): number {
  let total = 0;
  for (let k = 0; k < dias; k++) {
    const delDia = esperadoEn(h, insumo, h.hoy + k);
    // De hoy solo falta lo que aún no se ha consumido.
    total += k === 0 ? Math.max(0, delDia - (h.uso.get(insumo)?.get(h.hoy) ?? 0)) : delDia;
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
