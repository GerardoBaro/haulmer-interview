export type App = { Bindings: { DB: D1Database } };

export const entero = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
export const monto = (v: unknown): v is number => v === 0 || entero(v);
export const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Fecha AAAA-MM-DD que existe en el calendario. */
export const fechaValida = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toJSON()?.slice(0, 10) === v;

/** Número para wa.me: solo dígitos y con código de país. Sin código se asume un celular chileno. Null si no es válido. */
export function numeroWhatsApp(v: unknown): string | null {
  if (typeof v !== "string" || !/^\s*\+?[\d\s().-]+$/.test(v)) return null;
  const n = v.replace(/\D/g, "");
  if (/^9\d{8}$/.test(n) && !v.includes("+")) return `56${n}`;
  if (n.startsWith("56")) return /^569\d{8}$/.test(n) ? n : null;
  return v.includes("+") && /^[1-9]\d{7,14}$/.test(n) ? n : null;
}

/** Cuerpo JSON de la petición, o un objeto vacío si no es válido. */
export async function cuerpo(c: { req: { json: () => Promise<unknown> } }): Promise<Record<string, unknown>> {
  const b = await c.req.json().catch(() => null);
  return b && typeof b === "object" ? (b as Record<string, unknown>) : {};
}
