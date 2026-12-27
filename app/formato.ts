const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });
export const pesos = (n: number) => clp.format(n);
export const minutos = (desde: number) => Math.max(0, Math.floor((Date.now() - desde) / 60_000));
