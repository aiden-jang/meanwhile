import { defineConfig } from "vitest/config";

/*
 * Live-API tests are opt-in, never default.
 *
 * The polish doc is blunt about this and it is right: a suite that fails on a train, or when an
 * agency is doing maintenance, gets ignored, and an ignored suite is worse than no suite. Recorded
 * fixtures cover behaviour. `pnpm test:live` covers whether the world still looks the way the
 * fixtures say, and it is run deliberately rather than on every push.
 *
 * Gated on an environment variable rather than a CLI filter, so the default run cannot include
 * these by accident from a stray path argument.
 */
const includeLive = process.env["MEANWHILE_LIVE"] === "1";

export default defineConfig({
  /*
   * The same react-to-preact aliases vite.config.ts declares, because this file replaces that one.
   *
   * vitest reads its own config and never sees the app's, so removing `react` from the dependencies
   * broke three unit files the instant they imported a module importing it - `Cannot find package
   * 'react'`, resolved through Node with no alias in sight. Duplicated deliberately: the alternative is
   * importing vite.config.ts here for two lines and inheriting a plugin list the tests do not want.
   *
   * Two entries cover four specifiers: a string alias matches the whole name or a `name/` prefix and
   * rewrites only that part, so `react/jsx-runtime` and `react-dom/client` follow without being listed.
   */
  resolve: {
    alias: {
      react: "preact/compat",
      "react-dom": "preact/compat",
    },
  },
  test: {
    // Run files serially so other suites do not compete with the timed workloads.
    fileParallelism: false,
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      // Playwright owns these; vitest would import @playwright/test and fail on the first line.
      "**/e2e/**",
      "test-results/**",
      "playwright-report/**",
      "tools/**/*.test.mjs",
      ...(includeLive ? [] : ["**/*.live.test.ts"]),
    ],
  },
});
