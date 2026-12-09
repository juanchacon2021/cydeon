// Server-only data access for users (with roles).

import { db } from "./db";
import { getSessionUserId } from "./auth";
import { runWithContext, SERVICE_CONTEXT, ADMIN_CONTEXT } from "./request-context";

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

// --- Trusted service lookups (no session yet): run with the service role so
// RLS policies allow them. These are only reachable through server code that
// validates its inputs. ---

export async function getUserById(id: string) {
  return runWithContext(SERVICE_CONTEXT, () => db.user.findUnique({ where: { id } }));
}

export async function getUserByEmail(email: string) {
  return runWithContext(SERVICE_CONTEXT, () => db.user.findUnique({ where: { email } }));
}

export async function createCredentialsUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}) {
  // INSERT is allowed by the RLS policy, but Prisma's create() uses RETURNING,
  // which is subject to the SELECT policy — so run under the service role.
  return runWithContext(SERVICE_CONTEXT, () =>
    db.user.create({
      data: {
        ...input,
        provider: "credentials",
        role: roleForEmail(input.email),
        emailVerified: false,
      },
    }),
  );
}

export async function findOrCreateGoogleUser(input: {
  name: string;
  email: string;
  image?: string | null;
}) {
  return runWithContext(SERVICE_CONTEXT, async () => {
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
  });
}

/** Keep a user's role in sync with ADMIN_EMAILS (used on credentials login). */
export async function syncUserRole(userId: string, email: string) {
  const role = roleForEmail(email);
  return runWithContext(SERVICE_CONTEXT, () =>
    db.user.update({ where: { id: userId }, data: { role } }),
  );
}

export async function updateUserName(userId: string, name: string) {
  return runWithContext({ uid: userId, role: null }, () =>
    db.user.update({ where: { id: userId }, data: { name } }),
  );
}

/** Users with their order stats, for the admin panel. */
export async function getUsersWithStats() {
  const users = await runWithContext(ADMIN_CONTEXT, () =>
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { orders: true },
    }),
  );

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

export async function setEmailVerificationToken(userId: string, token: string) {
  return runWithContext(SERVICE_CONTEXT, () =>
    db.user.update({
      where: { id: userId },
      data: {
        emailVerificationToken: token,
        emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    }),
  );
}

export async function verifyEmailToken(token: string) {
  return runWithContext(SERVICE_CONTEXT, async () => {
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
  });
}

/**
 * Resolve the signed-in user and run `fn` with the database context (RLS)
 * scoped to that user. The role is resolved live from ADMIN_EMAILS, matching
 * the authorization used across the app.
 */
export async function withSession<T>(
  fn: (user: PublicUser | null) => Promise<T>,
): Promise<T> {
  const userId = await getSessionUserId();
  if (!userId) {
    return runWithContext({ uid: null, role: null }, () => fn(null));
  }

  const user = await runWithContext({ uid: userId, role: null }, () =>
    db.user.findUnique({ where: { id: userId } }),
  );

  if (!user) {
    return runWithContext({ uid: null, role: null }, () => fn(null));
  }

  const role = roleForEmail(user.email);
  return runWithContext({ uid: user.id, role }, () =>
    fn({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      role,
      emailVerified: user.emailVerified,
    }),
  );
}
