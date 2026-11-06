import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // `partialPrefetching` exige `cacheComponents` no Next.js 16. Como o cache
  // experimental foi desativado de propósito (ver commit 5d9e9c4), a
  // pre-fetch parcial fica desligada junto.
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
