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
      // Banco do ranking global.
      //
      // O `id` abaixo e um PLACEHOLDER valido. Antes de publicar, crie o
      // banco na Cloudflare e troque pelo UUID real:
      //
      //   npx cf d1 create baruktech-ranking
      //
      // Veja `docs/ranking.md` para o passo a passo completo.
      DB: bindings.d1({
        name: "baruktech-ranking",
        id: "00000000-0000-4000-8000-000000000000",
      }),
    },
    triggers: [
      // Limpeza diaria dos registros de partida (retencao de 30 dias).
      // 03:00 UTC = 00:00 no horario de Sao Paulo (UTC-3).
      triggers.scheduled({ schedule: "0 3 * * *" }),
    ],
  }),
});
