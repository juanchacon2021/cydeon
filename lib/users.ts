// Server-only data access for users (with roles).

import { db } from "./db";
import { getSessionUserId } from "./auth";

export type UserRole = "customer" | "admin";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  emailVerified: boolean;
};

function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/** Resolve the role for an email based on the ADMIN_EMAILS env var. */
export function roleForEmail(email: string): UserRole {
  return getAdminEmails().includes(email.toLowerCase()) ? "admin" : "customer";
}

export async function getUserById(id: string) {
  return db.user.findUnique({ where: { id } });
}

export async function getUserByEmail(email: string) {
  return db.user.findUnique({ where: { email } });
}

export async function createCredentialsUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}) {
  return db.user.create({
    data: {
      ...input,
      provider: "credentials",
      role: roleForEmail(input.email),
      emailVerified: false,
    },
  });
}

export async function findOrCreateGoogleUser(input: {
  name: string;
  email: string;
  image?: string | null;
}) {
  const role = roleForEmail(input.email);
  const existing = await db.user.findUnique({ where: { email: input.email } });

  if (existing) {
    // Google verifies the address, and role stays synced with ADMIN_EMAILS.
    if (existing.role !== role || !existing.emailVerified) {
      return db.user.update({
        where: { id: existing.id },
        data: { role, emailVerified: true },
      });
    }
    return existing;
  }

  return db.user.create({
    data: { ...input, provider: "google", role, emailVerified: true },
  });
}

/** Keep a user's role in sync with ADMIN_EMAILS (used on credentials login). */
export async function syncUserRole(userId: string, email: string) {
  const role = roleForEmail(email);
  return db.user.update({ where: { id: userId }, data: { role } });
}

export async function updateUserName(userId: string, name: string) {
  return db.user.update({ where: { id: userId }, data: { name } });
}

/** Users with their order stats, for the admin panel. */
export async function getUsersWithStats() {
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { orders: true },
  });

  return users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    orderCount: user.orders.length,
    units: user.orders.reduce((sum, order) => sum + order.quantity, 0),
    totalSpent: user.orders.reduce((sum, order) => sum + order.amountUsd, 0),
  }));
}

/** Returns the currently signed-in user, or null. */
export async function getCurrentUser(): Promise<PublicUser | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role as UserRole,
    emailVerified: user.emailVerified,
  };
}

export async function setEmailVerificationToken(userId: string, token: string) {
  return db.user.update({
    where: { id: userId },
    data: {
      emailVerificationToken: token,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });
}

export async function verifyEmailToken(token: string) {
  const user = await db.user.findUnique({
    where: { emailVerificationToken: token },
  });

  if (
    !user ||
    !user.emailVerificationExpires ||
    user.emailVerificationExpires.getTime() < Date.now()
  ) {
    return null;
  }

  return db.user.update({
    where: { id: user.id },
    data: {
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpires: null,
    },
  });
}
