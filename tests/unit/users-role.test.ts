import { describe, it, expect, afterEach, vi } from "vitest";
import { roleForEmail } from "@/lib/users";

// users.ts transitively imports lib/auth (which imports next/headers) and
// lib/db (Prisma). Neither is exercised by roleForEmail, but mock next/headers
// so the import graph is safe outside a Next.js request scope.
vi.mock("next/headers", () => ({
  cookies: () => ({ get: () => undefined, set: () => {}, delete: () => {} }),
}));

describe("roleForEmail", () => {
  const original = process.env.ADMIN_EMAILS;

  afterEach(() => {
    if (original === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = original;
  });

  it("returns admin for any email listed in ADMIN_EMAILS", () => {
    process.env.ADMIN_EMAILS = "a@example.com, b@example.com";
    expect(roleForEmail("a@example.com")).toBe("admin");
    expect(roleForEmail("b@example.com")).toBe("admin");
  });

  it("is case-insensitive and trims whitespace", () => {
    process.env.ADMIN_EMAILS = "  A@Example.com , B@example.com ";
    expect(roleForEmail("a@example.com")).toBe("admin");
    expect(roleForEmail("b@example.com")).toBe("admin");
  });

  it("returns customer for emails not listed", () => {
    process.env.ADMIN_EMAILS = "a@example.com";
    expect(roleForEmail("someone@example.com")).toBe("customer");
  });

  it("returns customer when ADMIN_EMAILS is empty", () => {
    process.env.ADMIN_EMAILS = "";
    expect(roleForEmail("a@example.com")).toBe("customer");
  });

  it("returns customer when ADMIN_EMAILS is unset", () => {
    delete process.env.ADMIN_EMAILS;
    expect(roleForEmail("a@example.com")).toBe("customer");
  });
});
