import { test, expect } from "@playwright/test";
import { resetDb, db } from "./helpers/db";

test.beforeEach(async () => {
  await resetDb();
});

test("verify-email redirects an invalid token to login", async ({ request }) => {
  const res = await request.get("/api/auth/verify-email?token=does-not-exist", {
    maxRedirects: 0,
  });
  expect(res.status()).toBeGreaterThanOrEqual(300);
  expect(res.status()).toBeLessThan(400);
  expect(res.headers()["location"]).toContain("verified=invalid");
});

test("verify-email redirects a valid token to success", async ({ request }) => {
  const email = `verify-${Date.now()}@test.dev`;
  await db.user.create({
    data: {
      name: "X",
      email,
      emailVerificationToken: "tok-123",
      emailVerificationExpires: new Date(Date.now() + 60_000),
    },
  });

  const res = await request.get("/api/auth/verify-email?token=tok-123", {
    maxRedirects: 0,
  });
  expect(res.status()).toBeGreaterThanOrEqual(300);
  expect(res.status()).toBeLessThan(400);
  expect(res.headers()["location"]).toContain("verified=success");
});

test("session is null when signed out", async ({ request }) => {
  const res = await request.get("/api/auth/session");
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body.user).toBeNull();
});

test("logout redirects home and clears the session cookie", async ({ request }) => {
  const res = await request.post("/api/auth/logout", { maxRedirects: 0 });
  expect(res.status()).toBeGreaterThanOrEqual(300);
  expect(res.status()).toBeLessThan(400);
  expect(res.headers()["set-cookie"]).toContain("cydeon_session");
});
