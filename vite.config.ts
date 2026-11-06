import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  plugins: [
    vinext(),
    cloudflare({
      // O estado local (inclusive o banco D1 de desenvolvimento) fica em
      // disco para sobreviver a reinicios e permitir aplicar migracoes com
      // `cf d1 migrations apply --local --persist-to .wrangler/state`.
      persistState: { path: ".wrangler/state" },
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
