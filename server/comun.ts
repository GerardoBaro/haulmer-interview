export type App = { Bindings: { DB: D1Database } };

export const entero = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
export const monto = (v: unknown): v is number => v === 0 || entero(v);
export const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Cuerpo JSON de la petición, o un objeto vacío si no es válido. */
export async function cuerpo(c: { req: { json: () => Promise<unknown> } }): Promise<Record<string, unknown>> {
  const b = await c.req.json().catch(() => null);
  return b && typeof b === "object" ? (b as Record<string, unknown>) : {};
}
