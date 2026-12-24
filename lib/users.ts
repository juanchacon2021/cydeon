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
    const email = input.email.toLowerCase();
    const role = roleForEmail(email);
    const existing = await db.user.findUnique({ where: { email } });

    if (existing) {
      // Whoever created an unverified account never proved they own the
      // address, so their password and token must not survive the link.
      if (!existing.emailVerified) {
        return await db.user.update({
          where: { id: existing.id },
          data: {
            name: input.name,
            image: input.image,
            provider: "google",
            role,
            emailVerified: true,
            passwordHash: null,
            emailVerificationToken: null,
            emailVerificationExpires: null,
          },
        });
      }
      if (existing.role !== role) {
        return await db.user.update({ where: { id: existing.id }, data: { role } });
      }
      return existing;
    }

    return await db.user.create({
      data: { ...input, email, provider: "google", role, emailVerified: true },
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
      include: { orders: { include: { units: { orderBy: { number: "asc" } } } } },
    }),
  );

  const active = ["reserved", "pending", "pending_verification", "paid"];

  return users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    // ADMIN_EMAILS is the source of truth; the stored role is only synced at login.
    role: roleForEmail(user.email),
    provider: user.provider,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
    orderCount: user.orders.length,
    units: user.orders
      .filter((order) => active.includes(order.status))
      .reduce((sum, order) => sum + order.quantity, 0),
    totalSpent: user.orders
      .filter((order) => order.status === "paid")
      .reduce((sum, order) => sum + order.amountUsd, 0),
    phone: [...user.orders]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .find((order) => order.phone)?.phone ?? null,
    orders: user.orders.map((order) => ({
      id: order.id,
      number: order.number,
      units: order.units,
      quantity: order.quantity,
      amountUsd: order.amountUsd,
      status: order.status,
      createdAt: order.createdAt,
    })),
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

  let user;
  try {
    user = await runWithContext({ uid: userId, role: null }, () =>
      db.user.findUnique({ where: { id: userId } }),
    );
  } catch (error) {
    console.error("Database unavailable while resolving session:", error);
    return runWithContext({ uid: null, role: null }, () => fn(null));
  }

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
