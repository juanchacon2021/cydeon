// Server-only data access for newsletter subscribers (backed by Prisma).
//
// For production, swap SQLite for Postgres/Neon (see prisma/schema.prisma) or
// pipe subscriptions to an email provider (Resend, Mailchimp, ConvertKit).

import { db } from "./db";

export async function addSubscriber(email: string): Promise<void> {
  const existing = await db.subscriber.findUnique({ where: { email } });

  if (existing) {
    throw new Error("DUPLICATE");
  }

  await db.subscriber.create({ data: { email } });
}

export async function getSubscriberCount(): Promise<number> {
  return db.subscriber.count();
}

export async function getSubscribers() {
  return db.subscriber.findMany({ orderBy: { createdAt: "desc" } });
}
