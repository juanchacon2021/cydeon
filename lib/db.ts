import { PrismaClient, type Prisma } from "@prisma/client";
import { getDbContext } from "./request-context";

// Singleton Prisma client for the Next.js dev hot-reload lifecycle.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const base =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

// Row Level Security: for every model query, set the transaction-local
// `app.uid` / `app.role` settings so Postgres RLS policies can scope rows to
// their owner. Queries without a request context fall back to empty values,
// which the policies deny (fail-safe). Values are parameterised — never
// concatenated — and scoped to the transaction so they cannot leak across
// pooled connections.
export const db = base.$extends({
  query: {
    $allModels: {
      async $allOperations({ args, query }) {
        const { uid, role } = getDbContext();
        const [, , result] = await base.$transaction([
          base.$executeRaw`SELECT set_config('app.uid', ${uid ?? ""}, true)`,
          base.$executeRaw`SELECT set_config('app.role', ${role ?? ""}, true)`,
          query(args),
        ]);
        return result;
      },
    },
  },
});

// Interactive transactions must NOT go through `db`: the extension above runs
// each model query in its own batch transaction, outside yours. This uses the
// base client and applies the RLS settings once, on the same connection.
export async function withTransaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
  options?: { isolationLevel?: Prisma.TransactionIsolationLevel },
): Promise<T> {
  const { uid, role } = getDbContext();
  return base.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.uid', ${uid ?? ""}, true)`;
    await tx.$executeRaw`SELECT set_config('app.role', ${role ?? ""}, true)`;
    return fn(tx);
  }, options);
}

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = base;
}
