import { Hono } from "hono";
import { acciones } from "./acciones.ts";
import { caja } from "./caja.ts";
import { carta } from "./carta.ts";
import { compras } from "./compras.ts";
import type { App } from "./comun.ts";
import { delivery } from "./delivery.ts";
import { cargarSiFalta, reiniciarDemo } from "./demo.ts";
import { inventario } from "./inventario.ts";
import { pedidos } from "./pedidos.ts";
import { prediccion } from "./prediccion.ts";
import { reportes } from "./reportes.ts";

const app = new Hono<App>();

app.route("/api", acciones);
app.route("/api", carta);
app.route("/api", pedidos);
app.route("/api", caja);
app.route("/api", reportes);
app.route("/api", compras);
app.route("/api", inventario);
app.route("/api", delivery);
app.route("/api", prediccion);

/** La interfaz lo consulta al abrir. La primera vez carga los datos de ejemplo. */
app.get("/api/demo", async (c) => c.json({ loaded_at: await cargarSiFalta(c.env.DB) }));

app.post("/api/demo/reiniciar", async (c) => {
  await reiniciarDemo(c.env.DB);
  return c.json({ ok: true });
});

app.notFound((c) => c.json({ error: "Ruta no encontrada." }, 404));
app.onError((e, c) => {
  console.error(e);
  return c.json({ error: "Algo falló en el servidor. Intenta de nuevo." }, 500);
});

export default app;
