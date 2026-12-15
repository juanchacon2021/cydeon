import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  createCredentialsUser,
  findOrCreateGoogleUser,
  getUserByEmail,
  setEmailVerificationToken,
  verifyEmailToken,
  getUsersWithStats,
  syncUserRole,
  updateUserName,
} from "@/lib/users";
import { db } from "@/lib/db";
import { resetDb, uniqueEmail } from "../helpers/db";

// users.ts imports lib/auth (which imports next/headers); mock it so the
// module graph is safe outside a Next.js request scope.
vi.mock("next/headers", () => ({
  cookies: () => ({ get: () => undefined, set: () => {}, delete: () => {} }),
}));

beforeEach(async () => {
  await resetDb();
});

describe("users (integration)", () => {
  const originalAdmin = process.env.ADMIN_EMAILS;

  afterEach(() => {
    if (originalAdmin === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = originalAdmin;
  });

  it("creates a credentials user as an unverified customer", async () => {
    const email = uniqueEmail();
    const user = await createCredentialsUser({
      name: "Jane Doe",
      email,
      passwordHash: "h",
    });
    expect(user.email).toBe(email);
    expect(user.emailVerified).toBe(false);
    expect(user.role).toBe("customer");
    expect(user.provider).toBe("credentials");
  });

  it("assigns the admin role from ADMIN_EMAILS at creation", async () => {
    const email = uniqueEmail("boss");
    process.env.ADMIN_EMAILS = email;
    const user = await createCredentialsUser({
      name: "Admin",
      email,
      passwordHash: "h",
    });
    expect(user.role).toBe("admin");
  });

  it("findOrCreateGoogleUser creates a verified user on first login", async () => {
    const email = uniqueEmail("g");
    const user = await findOrCreateGoogleUser({
      name: "Google User",
      email,
      image: "pic.png",
    });
    expect(user.provider).toBe("google");
    expect(user.emailVerified).toBe(true);
  });

  it("findOrCreateGoogleUser returns the same user on repeat login", async () => {
    const email = uniqueEmail("g");
    const first = await findOrCreateGoogleUser({ name: "Google", email });
    const second = await findOrCreateGoogleUser({ name: "Renamed", email });
    expect(second.id).toBe(first.id);
  });

  it("findOrCreateGoogleUser syncs role and verification for existing users", async () => {
    const email = uniqueEmail("boss");
    await createCredentialsUser({ name: "Existing", email, passwordHash: "h" });
    process.env.ADMIN_EMAILS = email;
    const user = await findOrCreateGoogleUser({ name: "Existing", email });
    expect(user.role).toBe("admin");
    expect(user.emailVerified).toBe(true);
    // The password set by whoever never verified the address is discarded.
    expect(user.passwordHash).toBeNull();
  });

  it("sets, then verifies an email token", async () => {
    const email = uniqueEmail();
    const user = await createCredentialsUser({ name: "X", email, passwordHash: "h" });
    await setEmailVerificationToken(user.id, "token-abc");

    const verified = await verifyEmailToken("token-abc");
    expect(verified?.id).toBe(user.id);
    expect(verified?.emailVerified).toBe(true);
    expect(verified?.emailVerificationToken).toBeNull();
  });

  it("rejects an unknown email token", async () => {
    const email = uniqueEmail();
    const user = await createCredentialsUser({ name: "X", email, passwordHash: "h" });
    await setEmailVerificationToken(user.id, "token-abc");
    await expect(verifyEmailToken("does-not-exist")).resolves.toBeNull();
  });

  it("rejects an expired email token", async () => {
    const email = uniqueEmail();
    const user = await createCredentialsUser({ name: "X", email, passwordHash: "h" });
    await setEmailVerificationToken(user.id, "token-abc");
    await db.user.update({
      where: { id: user.id },
      data: { emailVerificationExpires: new Date(Date.now() - 1000) },
    });
    await expect(verifyEmailToken("token-abc")).resolves.toBeNull();
  });

  it("getUsersWithStats aggregates order count, units and spend", async () => {
    const email = uniqueEmail();
    const user = await createCredentialsUser({ name: "Buyer", email, passwordHash: "h" });
    await db.order.createMany({
      data: [
        { number: 1, quantity: 2, name: "Buyer", email, country: "US", address: "a", city: "c", postalCode: "1", paymentMethod: "card", amountUsd: 498, status: "paid", userId: user.id },
        { number: 2, quantity: 1, name: "Buyer", email, country: "US", address: "a", city: "c", postalCode: "1", paymentMethod: "card", amountUsd: 49.99, status: "reserved", userId: user.id },
      ],
    });

    const stats = await getUsersWithStats();
    const row = stats.find((s) => s.id === user.id);
    expect(row).toBeDefined();
    expect(row?.orderCount).toBe(2);
    expect(row?.units).toBe(3);
    // Only the paid order counts as money spent.
    expect(row?.totalSpent).toBe(498);
  });

  it("syncUserRole updates the stored role", async () => {
    const email = uniqueEmail("boss");
    const user = await createCredentialsUser({ name: "X", email, passwordHash: "h" });
    process.env.ADMIN_EMAILS = email;
    await syncUserRole(user.id, email);
    const updated = await getUserByEmail(email);
    expect(updated?.role).toBe("admin");
  });

  it("updateUserName changes the stored name", async () => {
    const email = uniqueEmail();
    const user = await createCredentialsUser({ name: "Old", email, passwordHash: "h" });
    await updateUserName(user.id, "New Name");
    const updated = await getUserByEmail(email);
    expect(updated?.name).toBe("New Name");
  });
});
