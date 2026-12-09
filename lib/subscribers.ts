// Server-only data access for newsletter subscribers (backed by Prisma).

import { db } from "./db";
import { runWithContext, SERVICE_CONTEXT, ADMIN_CONTEXT } from "./request-context";

export async function addSubscriber(email: string): Promise<void> {
  await runWithContext(SERVICE_CONTEXT, async () => {
    const existing = await db.subscriber.findUnique({ where: { email } });
    if (existing) {
      throw new Error("DUPLICATE");
    }
    await db.subscriber.create({ data: { email } });
  });
}

export async function getSubscriberCount(): Promise<number> {
  return runWithContext(SERVICE_CONTEXT, () => db.subscriber.count());
}

export async function getSubscribers() {
  return runWithContext(ADMIN_CONTEXT, () =>
    db.subscriber.findMany({ orderBy: { createdAt: "desc" } }),
  );
}
