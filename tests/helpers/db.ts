import { db } from "@/lib/db";

/**
 * Wipe all rows so integration tests start from a clean slate.
 * Order matters: children (orders) before parents (users).
 */
export async function resetDb(): Promise<void> {
  await db.editionUnit.updateMany({ data: { orderId: null } });
  await db.order.deleteMany();
  await db.subscriber.deleteMany();
  await db.user.deleteMany();
}

let counter = 0;

/** Generate a unique email so tests never collide with each other. */
export function uniqueEmail(prefix = "user"): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}@test.cydeon.dev`;
}
