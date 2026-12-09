// Per-request database context for Row Level Security.
//
// The Prisma client (lib/db.ts) reads this context for every query and sets the
// Postgres `app.uid` / `app.role` settings so RLS policies can scope rows to
// their owner. Because AsyncLocalStorage does not propagate from a helper into
// its caller, the request's entry point must wrap its work in `runWithContext`
// (see `withSession` in lib/users.ts).

import { AsyncLocalStorage } from "node:async_hooks";

export type DbContext = {
  /** The authenticated user id, or null when anonymous. */
  uid: string | null;
  /** 'customer' | 'admin' | 'service' | null (anonymous). */
  role: string | null;
};

const storage = new AsyncLocalStorage<DbContext>();

/** Trusted server-side context that can read/write anything (used by auth, verification and public aggregates). */
export const SERVICE_CONTEXT: DbContext = { uid: null, role: "service" };
/** Admin context (used by admin-only reads/writes). */
export const ADMIN_CONTEXT: DbContext = { uid: null, role: "admin" };

export async function runWithContext<T>(
  ctx: DbContext,
  fn: () => T | Promise<T>,
): Promise<T> {
  // Await `fn` INSIDE the AsyncLocalStorage context: Prisma executes queries
  // lazily (when awaited), so resolving here keeps the store visible to the
  // query extension in lib/db.ts.
  return storage.run(ctx, async () => await fn());
}

export function getDbContext(): DbContext {
  const store = storage.getStore();
  if (store) return store;
  // In tests, direct DB access (seeding/assertions) runs as the service role so
  // RLS does not hide data from the test harness. In production the default is
  // an empty context, which the RLS policies deny (fail-safe).
  if (process.env.NODE_ENV === "test") return SERVICE_CONTEXT;
  return { uid: null, role: null };
}
