import { Hono } from "hono";
import { caja } from "./caja.ts";
import { carta } from "./carta.ts";
import { compras } from "./compras.ts";
import type { App } from "./comun.ts";
import { reiniciarDemo } from "./demo.ts";
import { inventario } from "./inventario.ts";
import { pedidos } from "./pedidos.ts";
import { reportes } from "./reportes.ts";

const app = new Hono<App>();

app.route("/api", carta);
app.route("/api", pedidos);
app.route("/api", caja);
app.route("/api", reportes);
app.route("/api", compras);
app.route("/api", inventario);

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
