// Server-only auth helpers.
//
// - Customer session: httpOnly cookie with `${userId}.${hmac(userId)}` (stateless).
// - Admin session: httpOnly cookie with a random value + HMAC, gated by a password.

import { cookies } from "next/headers";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "cydeon_admin";
export const SESSION_COOKIE = "cydeon_session";

const SECRET =
  process.env.AUTH_SECRET ?? process.env.ADMIN_PASSWORD ?? "dev-secret-change-me";

const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function sign(value: string): string {
  return createHmac("sha256", SECRET).update(value).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

function isSecure(): boolean {
  return process.env.NODE_ENV === "production";
}

// --- Admin ---

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;

  const bufferA = Buffer.from(password);
  const bufferB = Buffer.from(expected);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (!token) return false;

  const [value, signature] = token.split(".");
  if (!value || !signature) return false;

  return safeEqual(signature, sign(value));
}

export async function setAdminSession(): Promise<void> {
  const store = await cookies();
  const value = randomBytes(24).toString("hex");
  const token = `${value}.${sign(value)}`;

  store.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure(),
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearAdminSession(): Promise<void> {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}

// --- Customer ---

export function createSessionToken(userId: string): string {
  return `${userId}.${sign(userId)}`;
}

export async function getSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const [userId, signature] = token.split(".");
  if (!userId || !signature) return null;

  return safeEqual(signature, sign(userId)) ? userId : null;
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

// --- OAuth state (stateless, signed — no cookie needed) ---

export function createOAuthState(): string {
  const value = randomBytes(16).toString("hex");
  return `${value}.${sign(value)}`;
}

export function verifyOAuthState(state: string): boolean {
  const [value, signature] = state.split(".");
  if (!value || !signature) return false;
  return safeEqual(signature, sign(value));
}
