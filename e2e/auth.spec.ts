import { test, expect } from "@playwright/test";
import { resetDb, getVerificationToken, seedUser } from "./helpers/db";

test.beforeEach(async () => {
  await resetDb();
});

test("register → verify email → sign in", async ({ page }) => {
  const email = `buyer-${Date.now()}@test.dev`;

  await page.goto("/register");
  await page.locator("#name").fill("Jane Doe");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("password123");
  await page.locator("#confirm").fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByText(/check your email/i)).toBeVisible();

  // No real email service in tests: read the token straight from the test DB.
  const token = await getVerificationToken(email);
  expect(token).toBeTruthy();

  await page.goto(`/api/auth/verify-email?token=${token}`);
  await expect(page).toHaveURL(/verified=success/);
  await expect(page.getByText(/email verified successfully/i)).toBeVisible();

  await page.locator("#email").fill(email);
  await page.locator("#password").fill("password123");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/\/account/);
  await expect(page.getByRole("heading", { name: /jane doe/i })).toBeVisible();
});

test("an unverified user cannot sign in", async ({ page }) => {
  const email = `unverified-${Date.now()}@test.dev`;
  await seedUser(email, "password123", { verified: false });

  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("password123");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText(/verify your email/i)).toBeVisible();
});

test("an invalid verification link shows an error", async ({ page }) => {
  await page.goto("/api/auth/verify-email?token=does-not-exist");
  await expect(page).toHaveURL(/verified=invalid/);
  await expect(page.getByText(/invalid or has expired/i)).toBeVisible();
});
