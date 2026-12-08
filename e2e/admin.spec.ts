import { test, expect } from "@playwright/test";
import { resetDb, seedUser, seedOrder, adminEmail } from "./helpers/db";

test.beforeEach(async () => {
  await resetDb();
});

test("an admin can log in and reach the dashboard", async ({ page }) => {
  const email = adminEmail();
  await seedUser(email, "password123", { role: "admin" });

  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("password123");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/\/admin/);
  await expect(page.getByRole("heading", { name: /dashboard/i })).toBeVisible();
});

test("the admin dashboard has working tabs and a mark-paid modal", async ({ page }) => {
  const email = adminEmail();
  await seedUser(email, "password123", { role: "admin" });
  await seedOrder({ name: "Alice Buyer", email: "alice@test.dev" });

  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("password123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin/);

  // Orders tab is the default.
  await expect(page.getByText("Alice Buyer")).toBeVisible();

  await page.getByRole("button", { name: /customers/i }).click();
  await expect(page.getByText("Spent")).toBeVisible();

  await page.getByRole("button", { name: /subscribers/i }).click();

  await page.getByRole("button", { name: /orders/i }).click();
  await page.getByRole("button", { name: /mark paid/i }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/confirm payment/i)).toBeVisible();
});

test("an admin can mark an order paid", async ({ page }) => {
  const email = adminEmail();
  await seedUser(email, "password123", { role: "admin" });
  await seedOrder({ name: "Alice Buyer", email: "alice@test.dev" });

  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("password123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin/);

  await page.getByRole("button", { name: /mark paid/i }).click();
  await page.getByRole("button", { name: /confirm paid/i }).click();

  // Once paid, the order no longer shows a "Mark paid" button.
  await expect(page.getByRole("button", { name: /mark paid/i })).toHaveCount(0);
});
