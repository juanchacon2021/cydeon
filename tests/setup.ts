import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { resolve } from "node:path";
import { loadEnvFile } from "./helpers/env";

// Vitest runs without `globals: true`, so Testing Library cannot hook its
// auto-cleanup into a global afterEach. Register it explicitly instead.
afterEach(() => {
  cleanup();
});

// Load the dedicated test database configuration (.env.test) when present.
// It must define DATABASE_URL and DIRECT_URL pointing at the test database,
// so `lib/db.ts` (Prisma) connects there instead of the production database.
loadEnvFile(resolve(process.cwd(), ".env.test"));
