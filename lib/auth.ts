// Server-only auth helpers.
//
// Customer session: httpOnly cookie with `${userId}.${expiresAt}.${hmac}` (stateless).
// Roles are managed on the User model (see lib/users.ts), not here.

import { cookies } from "next/headers";
import { io } from "next/cache";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "cydeon_session";

const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

// Read on first use so that a missing secret fails loudly instead of falling back.
function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set and at least 32 characters long");
  }
  return secret;
}

function sign(value: string): string {
  return createHmac("sha256", getSecret()).update(value).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

function isSecure(): boolean {
  return process.env.NODE_ENV === "production";
}

// --- Customer session ---

export function createSessionToken(userId: string): string {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const payload = `${userId}.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

export async function getSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const [userId, expiresAt, signature, extra] = token.split(".");
  if (!userId || !expiresAt || !signature || extra !== undefined) return null;
  if (!safeEqual(signature, sign(`${userId}.${expiresAt}`))) return null;

  // Cache Components: reading the clock must happen at request time.
  await io();
  return Number(expiresAt) > Date.now() / 1000 ? userId : null;
}

export async function setUserSession(userId: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure(),
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearUserSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

// --- OAuth state (random value, also stored in a cookie on the same browser) ---

export function createOAuthState(): string {
  return randomBytes(32).toString("hex");
}

export function verifyOAuthState(state: string, cookieValue: string | undefined): boolean {
  return Boolean(cookieValue) && safeEqual(state, cookieValue as string);
}
