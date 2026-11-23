import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Imagen de producción autocontenida para ECS/Fargate (server.js + node_modules mínimos).
  output: "standalone",
  // Cache Components se habilitará cuando exista una estrategia de caché por dominio.
  // Ver docs/adr/0002-cache-components-off.md
  reactCompiler: true,
  turbopack: {
    // Raíz explícita: evita que Turbopack infiera la raíz a partir de lockfiles ajenos
    // en directorios superiores (warning en build y watch innecesario fuera del repo).
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
