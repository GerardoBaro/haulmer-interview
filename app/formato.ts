const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });
const hora = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const fecha = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", weekday: "short", day: "numeric", month: "short" });

export const pesos = (n: number) => (n < 0 ? "-" : "") + clp.format(Math.abs(n));
export const aHora = (ms: number) => hora.format(ms);
export const aFecha = (ms: number) => fecha.format(ms);
export const minutos = (desde: number) => Math.max(0, Math.floor((Date.now() - desde) / 60_000));
export const plural = (n: number, uno: string, varios = `${uno}s`) => `${n} ${n === 1 ? uno : varios}`;
/** "Mesa 4" o "Para llevar, Ana". */
export const lugar = (p: { table_name: string | null; customer: string }) =>
  p.table_name ? `Mesa ${p.table_name}` : `Para llevar, ${p.customer}`;
/** Lee "$12.500" como 12500. Vacío da null. */
export const leerMonto = (s: string) => {
  const d = s.replace(/\D/g, "");
  return d ? Number(d) : null;
};
export const metodo = { card: "Tarjeta", cash: "Efectivo" } as const;
