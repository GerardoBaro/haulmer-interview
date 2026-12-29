export type App = { Bindings: { DB: D1Database } };

export const entero = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
export const monto = (v: unknown): v is number => v === 0 || entero(v);
export const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Fecha AAAA-MM-DD que existe en el calendario. */
export const fechaValida = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toJSON()?.slice(0, 10) === v;

/** Cuerpo JSON de la petición, o un objeto vacío si no es válido. */
export async function cuerpo(c: { req: { json: () => Promise<unknown> } }): Promise<Record<string, unknown>> {
  const b = await c.req.json().catch(() => null);
  return b && typeof b === "object" ? (b as Record<string, unknown>) : {};
}
