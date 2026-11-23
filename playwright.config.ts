import { defineConfig, devices } from "@playwright/test";

/**
 * E2E sin backend real:
 * - `e2e/mock-api/server.mjs` sustituye al API (las lecturas admin ocurren en el servidor y
 *   `page.route` no las ve). La app de e2e apunta a él con `API_URL`.
 * - La app corre en un puerto propio (3100) para no reutilizar por error un `npm run dev`
 *   local conectado al API real.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
const MOCK_API_PORT = Number(process.env.MOCK_API_PORT ?? 4010);
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    locale: "es-MX",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node e2e/mock-api/server.mjs",
      url: `http://localhost:${MOCK_API_PORT}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: { MOCK_API_PORT: String(MOCK_API_PORT) },
    },
    {
      command: `npx next dev --port ${PORT}`,
      url: `${baseURL}/login`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: {
        API_URL: `http://localhost:${MOCK_API_PORT}`,
        NEXT_PUBLIC_APP_NAME: "KPI Platform",
        SESSION_SECRET: "e2e-local-secret-with-32-characters-min",
      },
    },
  ],
});
