const timeZone = "America/Santiago";
const reloj = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const dia = new Intl.DateTimeFormat("es-CL", { timeZone, weekday: "short", day: "numeric" });

export const DIA = 86_400_000;

/** Medianoche de hoy en Chile. Se desvía una hora solo los dos días al año con cambio de hora. */
export function inicioDelDia(ahora: number): number {
  const [h = 0, m = 0, s = 0] = reloj.format(ahora).split(":").map(Number);
  return ahora - (h * 3600 + m * 60 + s) * 1000 - (ahora % 1000);
}

/** Hora ("14") o día ("lun 5") en Chile. */
export const parteLocal = (ms: number, parte: "hora" | "dia") =>
  parte === "hora" ? reloj.format(ms).slice(0, 2) : dia.format(ms).replace(/[,.]/g, "");
