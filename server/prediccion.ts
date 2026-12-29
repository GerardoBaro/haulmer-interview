import { Hono } from "hono";
import type { App } from "./comun.ts";
import { DIA, fechaLocal, inicioDelDia } from "./fechas.ts";
import { armarHistorial, esperadoEn, type FilaUso, leerInventario, usoEsperado, VENTANA } from "./sugerencia.ts";

export const prediccion = new Hono<App>();

const SEMANA = 7;
const redondear = (n: number) => Math.round(n * 10) / 10;

/**
 * Platos e insumos esperados para hoy y los seis días siguientes.
 * Usa el mismo promedio por día de la semana que la sugerencia de compra.
 */
prediccion.get("/prediccion", async (c) => {
  const db = c.env.DB;
  const desde = inicioDelDia(Date.now()) - VENTANA * DIA;
  const [platos, ventas] = await db.batch([
    db.prepare("SELECT id, name, id IN (SELECT dish_id FROM recipes) AS recipe FROM dishes ORDER BY id"),
    db
      .prepare(
        `SELECT dish_id AS id, CAST((sent_at - ?1) / 86400000 AS INTEGER) AS dia, SUM(qty) AS qty
         FROM order_items WHERE status <> 'cancelled' AND sent_at >= ?1 GROUP BY 1, 2`,
      )
      .bind(desde),
  ]);
  const h = armarHistorial((ventas?.results ?? []) as FilaUso[]);
  const { insumos, historial } = await leerInventario(db);
  const ids = [...h.uso.keys()];
  const vendido = (d: number) => ids.reduce((s, id) => s + (h.uso.get(id)!.get(d) ?? 0), 0);
  const esperado = (d: number, hasta?: number) => ids.reduce((s, id) => s + esperadoEn(h, id, d, hasta), 0);
  // Mediodía, para que un cambio de hora no mueva la fecha.
  const fecha = (d: number) => fechaLocal(desde + d * DIA + DIA / 2);

  // Prueba hacia atrás: predice cada día de la última semana solo con lo que se sabía antes.
  let desvio = 0;
  let real = 0;
  const previos = Array.from({ length: SEMANA }, (_, i) => h.hoy - SEMANA + i).filter((d) => d >= h.primero);
  for (const d of previos.filter((x) => x - h.primero >= SEMANA)) {
    desvio += Math.abs(esperado(d, d) - vendido(d));
    real += vendido(d);
  }
  const proximos = Array.from({ length: SEMANA }, (_, k) => h.hoy + k);

  return c.json({
    history_days: Math.max(0, h.hoy - h.primero),
    error: real ? desvio / real : null,
    days: [
      ...previos.map((d) => ({ date: fecha(d), sold: vendido(d), expected: null })),
      ...proximos.map((d) => ({ date: fecha(d), sold: null, expected: Math.round(esperado(d)) })),
    ],
    dishes: ((platos?.results ?? []) as { id: number; name: string; recipe: 0 | 1 }[])
      .map((p) => {
        const days = proximos.map((d) => redondear(esperadoEn(h, p.id, d)));
        return { ...p, days, total: Math.round(days.reduce((s, n) => s + n, 0)) };
      })
      .filter((p) => p.total)
      .sort((a, b) => b.total - a.total),
    supplies: insumos
      .map((i) => {
        const corte = proximos.findIndex((_, k) => usoEsperado(historial, i.id, k + 1) > Math.max(0, i.stock));
        return {
          id: i.id,
          supplier_id: i.supplier_id,
          name: i.name,
          unit: i.unit,
          need: usoEsperado(historial, i.id, SEMANA),
          stock: i.stock,
          incoming: i.incoming,
          runs_out: corte < 0 ? null : fecha(h.hoy + corte),
        };
      })
      .filter((i) => i.need)
      .sort((a, b) => (a.runs_out ?? "9").localeCompare(b.runs_out ?? "9")),
  });
});
