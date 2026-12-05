// Server-only auth helpers for the admin panel.
//
// Stateless session: an httpOnly cookie holding a random value + HMAC
// signature. No session store needed; the secret never leaves the server.

import { cookies } from "next/headers";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const COOKIE_NAME = "cydeon_admin";
const SECRET =
  process.env.AUTH_SECRET ?? process.env.ADMIN_PASSWORD ?? "dev-secret-change-me";

function sign(value: string): string {
  return createHmac("sha256", SECRET).update(value).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;

  const bufferA = Buffer.from(password);
  const bufferB = Buffer.from(expected);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

export async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return false;

  const [value, signature] = token.split(".");
  if (!value || !signature) return false;

  return safeEqual(signature, sign(value));
}

export async function setSession(): Promise<void> {
  const store = await cookies();
  const value = randomBytes(24).toString("hex");
  const token = `${value}.${sign(value)}`;

  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
