import { test, expect } from "@playwright/test";
import { resetDb, db } from "./helpers/db";

test.beforeEach(async () => {
  await resetDb();
});

test("newsletter signup adds a subscriber", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email address").fill(`sub-${Date.now()}@test.dev`);
  await page.getByRole("button", { name: /join/i }).click();

  await expect(page.getByRole("status")).toBeVisible();
  expect(await db.subscriber.count()).toBe(1);
});
