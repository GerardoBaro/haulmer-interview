const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });
const hora = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const fecha = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", weekday: "short", day: "numeric", month: "short" });

export const pesos = (n: number) => (n < 0 ? "-" : "") + clp.format(Math.abs(n));
export const aHora = (ms: number) => hora.format(ms);
export const aFecha = (ms: number) => fecha.format(ms);
export const minutos = (desde: number) => Math.max(0, Math.floor((Date.now() - desde) / 60_000));
export const plural = (n: number, uno: string, varios = `${uno}s`) => `${n} ${n === 1 ? uno : varios}`;
/** "Mesa 4", "Delivery, Ana" o "Para llevar, Ana". */
export const lugar = (p: { table_name: string | null; customer: string; address: string | null }) =>
  p.table_name ? `Mesa ${p.table_name}` : `${p.address ? "Delivery" : "Para llevar"}, ${p.customer}`;
/** Lee "$12.500" como 12500. Vacío da null. */
export const leerMonto = (s: string) => {
  const d = s.replace(/\D/g, "");
  return d ? Number(d) : null;
};
export const metodo = { card: "Tarjeta", cash: "Efectivo" } as const;

const calendario = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit" });
const DIA = 86_400_000;
/** Fecha AAAA-MM-DD en Chile, sumando días a hoy. */
export const fechaEn = (dias: number) => calendario.format(Date.now() + dias * DIA);
/** Muestra una fecha AAAA-MM-DD. El mediodía UTC cae en el mismo día en Chile. */
export const verFecha = (f: string) => aFecha(Date.parse(`${f}T12:00:00Z`));
export const sumarDias = (ms: number, dias: number) => ms + dias * DIA;

const numero = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2 });
const GRANDE = { g: "kg", ml: "L", un: "un" } as const;
export const factor = (u: "g" | "ml" | "un") => (u === "un" ? 1 : 1000);
export const unidadGrande = (u: "g" | "ml" | "un") => GRANDE[u];
/** 1500 g se muestra como "1,5 kg". */
export const medida = (n: number, u: "g" | "ml" | "un") => `${numero.format(n / factor(u))} ${GRANDE[u]}`;
/** "10 kg" o "2 × saco de 25 kg". */
export const envases = (n: number, pack: string) => (pack === "kg" ? `${n} kg` : `${n} × ${pack}`);
/** Lee "1,5" como 1.5. Vacío o inválido da null. */
export const leerDecimal = (s: string) => {
  const t = s.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
};
/** Días de calendario: "hoy", "ayer" o "hace 5 días". */
export const haceDias = (n: number) => (n === 0 ? "hoy" : n === 1 ? "ayer" : `hace ${n} días`);
