// Server-only data access for users.

import { db } from "./db";
import { getSessionUserId } from "./auth";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
};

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
    data: { ...input, provider: "credentials" },
  });
}

export async function findOrCreateGoogleUser(input: {
  name: string;
  email: string;
  image?: string | null;
}) {
  const existing = await db.user.findUnique({ where: { email: input.email } });
  if (existing) return existing;

  return db.user.create({
    data: { ...input, provider: "google" },
  });
}

/** Returns the currently signed-in user, or null. */
export async function getCurrentUser(): Promise<PublicUser | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return null;

  return { id: user.id, name: user.name, email: user.email, image: user.image };
}
