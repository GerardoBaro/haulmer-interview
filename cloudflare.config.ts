import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./server/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "caso-coworker",
    compatibilityDate: "2026-12-08",
    entrypoint,
    assets: { notFoundHandling: "single-page-application", runWorkerFirst: ["/api/*"] },
    env: {
      // Solo existe en local: este id no corresponde a una base real.
      DB: bindings.d1({ id: "00000000-0000-4000-8000-000000000001", name: "coworker-local" }),
    },
  },
});
