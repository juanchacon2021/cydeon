import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "."),
    },
  },
  test: {
    // Default to a fast Node environment; component tests opt into the DOM via
    // the `// @vitest-environment happy-dom` docblock.
    environment: "node",
    // Isolate each file in its own process (Prisma native engine + Windows DLL)
    // and run files one at a time so integration tests can safely reset the DB.
    pool: "forks",
    fileParallelism: false,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["**/node_modules/**", "e2e/**", ".next/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      exclude: [
        "node_modules/**",
        "tests/**",
        "e2e/**",
        ".next/**",
        "prisma/**",
        "scripts/**",
        "next-env.d.ts",
        "next.config.ts",
        "eslint.config.mjs",
        "**/*.d.ts",
      ],
    },
  },
});
