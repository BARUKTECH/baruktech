import { defineConfig } from "vite";

// GitHub Pages serve este projeto em https://baruktech.github.io/baruktech/,
// por isso o build de publicacao usa base "/baruktech/" (modo "pages").
// No desenvolvimento e no preview local a base continua "/".
export default defineConfig(({ mode }) => ({
  base: mode === "pages" ? "/baruktech/" : "/",
}));
