import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../../lib/password";
import { loadEnvFile } from "../../tests/helpers/env";
import { resolve } from "node:path";

// Ensure the test DB env is loaded before instantiating Prisma.
loadEnvFile(resolve(process.cwd(), ".env.test"));

export const db = new PrismaClient();

export async function resetDb(): Promise<void> {
  await db.order.deleteMany();
  await db.subscriber.deleteMany();
  await db.user.deleteMany();
}

export async function seedUser(
  email: string,
  password: string,
  opts: { role?: string; verified?: boolean; name?: string } = {},
) {
  const passwordHash = await hashPassword(password);
  return db.user.create({
    data: {
      name: opts.name ?? "E2E User",
      email,
      passwordHash,
      emailVerified: opts.verified ?? true,
      role: opts.role ?? "customer",
    },
  });
}

export async function seedOrder(
  input: {
    number?: number;
    quantity?: number;
    name?: string;
    email?: string;
    status?: string;
    userId?: string | null;
  } = {},
) {
  const quantity = input.quantity ?? 1;
  return db.order.create({
    data: {
      number: input.number ?? 1,
      quantity,
      name: input.name ?? "E2E Buyer",
      email: input.email ?? "buyer@test.dev",
      country: "US",
      address: "123 Founder Ave",
      city: "New York",
      postalCode: "10001",
      paymentMethod: "card",
      amountUsd: quantity * 49.99,
      status: input.status ?? "reserved",
      userId: input.userId ?? null,
    },
  });
}

export async function getVerificationToken(email: string): Promise<string | null> {
  const user = await db.user.findUnique({ where: { email } });
  return user?.emailVerificationToken ?? null;
}

/** First admin email from ADMIN_EMAILS (used to seed a real admin for E2E). */
export function adminEmail(): string {
  return (process.env.ADMIN_EMAILS ?? "admin@test.cydeon.dev")
    .split(",")[0]
    .trim();
}
