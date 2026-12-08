import { defineConfig, devices } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const envFile = resolve(root, ".env.test");

// Load .env.test (test database + secrets) so the app under test never touches
// the production database.
let hasTestEnv = true;
try {
  const content = readFileSync(envFile, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key && !(key in process.env)) process.env[key] = value;
  }
} catch {
  hasTestEnv = false;
}

if (!hasTestEnv) {
  throw new Error(
    "E2E requires a `.env.test` file with DATABASE_URL/DIRECT_URL pointing at the " +
      "dedicated test database (and ADMIN_EMAILS + AUTH_SECRET). Copy `.env.test.example` " +
      "to `.env.test` and fill it in, then run `npm run db:test:migrate`.",
  );
}

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    actionTimeout: 15_000,
  },
  expect: { timeout: 15_000 },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Test the production build: no on-demand compilation, so the first request
    // to any route/server action is as fast as every other.
    command: `npm run build && npx next start --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: { ...process.env, NEXT_PUBLIC_SITE_URL: baseURL },
  },
});
