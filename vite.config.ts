import { cityPages } from "./tools/city-pages.mjs";
import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { observationDevelopment } from "./worker/development";
import { moonfallSharePages } from "./tools/moonfall-share-pages.mjs";
import { tongaSharePages } from "./tools/tonga-share-pages.mjs";

export default defineConfig({
  // The preset supplies Preact refresh for the Vite dev server.
  plugins: [
    cityPages(),
    preact(),
    tailwindcss(),
    observationDevelopment(),
    tongaSharePages(),
    moonfallSharePages(),
  ],
  // Node test imports need the same React compatibility aliases as the browser build.
  resolve: {
    alias: {
      react: "preact/compat",
      "react-dom": "preact/compat",
    },
  },
  build: {
    assetsDir: "a",
    manifest: true,
    // Let import() request these entries. WebKit can retain a failed modulepreload across reloads.
    modulePreload: {
      resolveDependencies: (_entry, dependencies) =>
        dependencies.filter((dependency) => !/^a\/(?:RuptureStage|Globe)-[^/]+\.js$/.test(dependency)),
    },
    // Separate chunks keep the JavaScript budgets attributable to the code that changed.
    rollupOptions: {
      input: ["index.html", "city.html", "planner.html"],
      output: {
        manualChunks: (id) => {
          // A manual chunk would make these deferred geography modules part of the eager preload.
          if (
            id.includes("plateMotion.json") ||
            id.includes("slab.json") ||
            id.includes("stars.json") ||
            id.includes("figures.json") ||
            id.endsWith("/src/geo/tonight.ts") ||
            id.endsWith("/src/geo/eclipse2027.ts") ||
            id.endsWith("/src/geo/nightTrail.ts")
          )
            return undefined;
          if (/\/src\/geo\/(sun|sphere|nightWindow)\.ts$/.test(id)) return "solar";
          if (id.endsWith("/src/index.css")) return "theme";
          // Sky math has its own budget. City pages share solar calculations without the world geometry.
          if (/\/src\/geo\/(stars|moon|planets|eclipse|aprilEclipse|aprilEclipseData)\.ts$/.test(id))
            return "sky";
          if (id.includes("world-atlas") || id.includes("/src/geo/")) return "land";
          if (id.includes("/node_modules/three/")) return "three";
          // Keep the existing vendor budget name for the React compatibility runtime.
          if (id.includes("/node_modules/preact") || id.includes("/node_modules/react")) return "react";
          return undefined;
        },
      },
    },
  },
});
