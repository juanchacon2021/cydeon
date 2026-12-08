import { test, expect } from "@playwright/test";
import { resetDb, seedUser } from "./helpers/db";

test.beforeEach(async () => {
  await resetDb();
});

test("a signed-in verified customer can reserve a piece", async ({ page }) => {
  const email = `buyer-${Date.now()}@test.dev`;
  await seedUser(email, "password123");

  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("password123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/account/);

  await page.goto("/checkout");
  // name + email are prefilled from the account; fill the remaining fields.
  await page.locator("#country").fill("United States");
  await page.locator("#postalCode").fill("10001");
  await page.locator("#address").fill("123 Founder Ave");
  await page.locator("#city").fill("New York");
  await page.getByRole("button", { name: /reserve your piece/i }).click();

  await expect(page).toHaveURL(/\/order\//);
  await expect(page.getByText(/order confirmed/i)).toBeVisible();
});

test("a guest is redirected from checkout to login", async ({ page }) => {
  await page.goto("/checkout");
  await expect(page).toHaveURL(/\/login\?next=\/checkout/);
});
