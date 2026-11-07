import { bindings, defineConfig, defineWorker, triggers } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "baruktech",
    // Entrada personalizada: trata `/api/ranking*` com acesso direto aos
    // bindings do ambiente e delega o restante ao Vinext.
    entrypoint: "./worker/index.ts",
    compatibilityDate: "2026-11-06",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      // Banco do ranking global (Cloudflare D1).
      //
      // UUID real do banco `baruktech-ranking` criado em 07/11/2026.
      DB: bindings.d1({
        name: "baruktech-ranking",
        id: "d668bed8-8bb9-4d6f-b0c1-d9d6b392a4cd",
      }),
    },
    triggers: [
      // Limpeza diaria dos registros de partida (retencao de 30 dias).
      // 03:00 UTC = 00:00 no horario de Sao Paulo (UTC-3).
      triggers.scheduled({ schedule: "0 3 * * *" }),
    ],
  }),
});
