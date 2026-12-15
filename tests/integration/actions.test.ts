import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  register,
  login,
  resendVerification,
  placeOrder,
  subscribe,
  markOrderPaid,
  updateProfile,
} from "@/lib/actions";
import { createSessionToken, SESSION_COOKIE } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { PRODUCT } from "@/lib/config";
import { db } from "@/lib/db";
import { resetDb, uniqueEmail } from "../helpers/db";

// --- Mocks for Next.js server-only APIs ---
const cookiesMock = vi.fn();
vi.mock("next/headers", () => ({
  cookies: (...args: unknown[]) => cookiesMock(...args),
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), io: async () => {} }));
vi.mock("@/lib/stripe", () => ({
  createCheckoutSession: vi.fn(async () => ({
    id: "cs_test_mock",
    url: "https://checkout.stripe.com/c/pay/cs_test_mock",
  })),
}));

const redirectMock = vi.mocked(redirect);
const revalidateMock = vi.mocked(revalidatePath);

function noSession() {
  cookiesMock.mockResolvedValue({
    get: () => undefined,
    set: vi.fn(),
    delete: vi.fn(),
  });
}

function sessionAs(userId: string) {
  const token = createSessionToken(userId);
  cookiesMock.mockResolvedValue({
    get: (name: string) =>
      name === SESSION_COOKIE ? { value: token } : undefined,
    set: vi.fn(),
    delete: vi.fn(),
  });
}

function formData(obj: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(obj)) fd.set(key, value);
  return fd;
}

function orderFields(overrides: Record<string, string> = {}) {
  return {
    name: "Buyer",
    email: uniqueEmail(),
    country: "US",
    address: "123 Ave",
    city: "NY",
    postalCode: "10001",
    paymentMethod: "card",
    quantity: "1",
    ...overrides,
  };
}

const originalAdmin = process.env.ADMIN_EMAILS;

beforeEach(async () => {
  // Don't depend on the developer's .env, and never send real email.
  process.env.CYDEON_TEST_COUNTRY = "US";
  process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
  delete process.env.RESEND_API_KEY;
  await resetDb();
  redirectMock.mockReset();
  revalidateMock.mockReset();
  noSession();
});

afterEach(() => {
  if (originalAdmin === undefined) delete process.env.ADMIN_EMAILS;
  else process.env.ADMIN_EMAILS = originalAdmin;
});

describe("register", () => {
  it("creates an unverified user with a verification token", async () => {
    const email = uniqueEmail();
    const res = await register(
      {},
      formData({ name: "Jane Doe", email, password: "password123", confirm: "password123" }),
    );

    expect(res.status).toBe("success");
    const user = await db.user.findUnique({ where: { email } });
    expect(user).toBeTruthy();
    expect(user?.emailVerified).toBe(false);
    expect(user?.emailVerificationToken).toBeTruthy();
  });

  it("rejects a weak password", async () => {
    const res = await register(
      {},
      formData({ name: "Jane", email: uniqueEmail(), password: "short", confirm: "short" }),
    );
    expect(res.status).toBe("error");
    expect(res.message).toContain("8");
  });

  it("rejects mismatched passwords", async () => {
    const res = await register(
      {},
      formData({
        name: "Jane",
        email: uniqueEmail(),
        password: "password123",
        confirm: "different123",
      }),
    );
    expect(res.status).toBe("error");
  });

  it("rejects an invalid email", async () => {
    const res = await register(
      {},
      formData({ name: "Jane", email: "not-an-email", password: "password123", confirm: "password123" }),
    );
    expect(res.status).toBe("error");
  });

  it("rejects a duplicate email", async () => {
    const email = uniqueEmail();
    const first = await register(
      {},
      formData({ name: "Jane", email, password: "password123", confirm: "password123" }),
    );
    expect(first.status).toBe("success");

    const second = await register(
      {},
      formData({ name: "Jane", email, password: "password123", confirm: "password123" }),
    );
    expect(second.status).toBe("error");
    expect(second.message).toContain("Ya existe");
  });
});

describe("login", () => {
  async function seedUser(email: string, password: string, verified = true) {
    const passwordHash = await hashPassword(password);
    return db.user.create({ data: { name: "Jane", email, passwordHash, emailVerified: verified } });
  }

  it("signs in a verified customer and redirects to /account", async () => {
    const email = uniqueEmail();
    await seedUser(email, "password123");

    await login({}, formData({ email, password: "password123" }));
    expect(redirectMock).toHaveBeenCalledWith("/account");
  });

  it("redirects admins to /admin", async () => {
    const email = uniqueEmail("boss");
    process.env.ADMIN_EMAILS = email;
    await seedUser(email, "password123");

    await login({}, formData({ email, password: "password123" }));
    expect(redirectMock).toHaveBeenCalledWith("/admin");
  });

  it("honours a safe `next` param", async () => {
    const email = uniqueEmail();
    await seedUser(email, "password123");

    await login({}, formData({ email, password: "password123", next: "/account" }));
    expect(redirectMock).toHaveBeenCalledWith("/account");
  });

  it("ignores an external `next` param", async () => {
    const email = uniqueEmail();
    await seedUser(email, "password123");

    await login({}, formData({ email, password: "password123", next: "https://evil.example" }));
    expect(redirectMock).toHaveBeenCalledWith("/account");
  });

  it("blocks an unverified user", async () => {
    const email = uniqueEmail();
    await seedUser(email, "password123", false);

    const res = await login({}, formData({ email, password: "password123" }));
    expect(res.status).toBe("error");
    expect(res.message).toContain("verifica");
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("rejects a wrong password", async () => {
    const email = uniqueEmail();
    await seedUser(email, "password123");

    const res = await login({}, formData({ email, password: "wrong-password" }));
    expect(res.status).toBe("error");
  });

  it("rejects a nonexistent account", async () => {
    const res = await login({}, formData({ email: uniqueEmail(), password: "whatever123" }));
    expect(res.status).toBe("error");
  });
});

describe("resendVerification", () => {
  it("rejects an invalid email", async () => {
    const res = await resendVerification({}, formData({ email: "bad" }));
    expect(res.status).toBe("error");
  });

  it("responds generically for an unknown email", async () => {
    const res = await resendVerification({}, formData({ email: uniqueEmail() }));
    expect(res.status).toBe("success");
  });

  it("reports an already-verified email", async () => {
    const email = uniqueEmail();
    await db.user.create({ data: { name: "X", email, emailVerified: true } });
    const res = await resendVerification({}, formData({ email }));
    expect(res.status).toBe("success");
    expect(res.message).toContain("ya está verificado");
  });

  it("issues a new token for an unverified user", async () => {
    const email = uniqueEmail();
    await db.user.create({ data: { name: "X", email, emailVerified: false } });
    const res = await resendVerification({}, formData({ email }));
    expect(res.status).toBe("success");

    const user = await db.user.findUnique({ where: { email } });
    expect(user?.emailVerificationToken).toBeTruthy();
  });
});

describe("placeOrder", () => {
  it("requires a signed-in user", async () => {
    noSession();
    const res = await placeOrder({}, formData(orderFields()));
    expect(res.status).toBe("error");
    expect(res.message).toContain("inicia sesión");
  });

  it("rejects admins", async () => {
    const admin = await db.user.create({
      data: { name: "A", email: uniqueEmail("boss"), role: "admin", emailVerified: true },
    });
    process.env.ADMIN_EMAILS = admin.email;
    sessionAs(admin.id);

    const res = await placeOrder({}, formData(orderFields()));
    expect(res.status).toBe("error");
    expect(res.message).toContain("administradores");
  });

  it("rejects unverified users", async () => {
    const user = await db.user.create({
      data: { name: "U", email: uniqueEmail(), emailVerified: false },
    });
    sessionAs(user.id);

    const res = await placeOrder({}, formData(orderFields()));
    expect(res.status).toBe("error");
    expect(res.message).toContain("verifica");
  });

  it("creates an order and redirects to its confirmation page", async () => {
    const user = await db.user.create({
      data: { name: "U", email: uniqueEmail(), emailVerified: true },
    });
    sessionAs(user.id);

    await placeOrder({}, formData(orderFields({ email: user.email })));

    const order = await db.order.findFirst({ where: { userId: user.id } });
    expect(order).toBeTruthy();
    expect(order?.quantity).toBe(1);
    expect(order?.amountUsd).toBe(PRODUCT.priceUsd);
    expect(redirectMock).toHaveBeenCalledWith(
      "https://checkout.stripe.com/c/pay/cs_test_mock",
    );
  });

  it("rejects a sold-out order", async () => {
    const user = await db.user.create({
      data: { name: "U", email: uniqueEmail(), emailVerified: true },
    });
    sessionAs(user.id);

    // Stock is tracked per unit: give all of them to one paid order.
    const holder = await db.order.create({
      data: {
        number: 1,
        quantity: PRODUCT.totalUnits,
        name: "x",
        email: "x@t.dev",
        country: "US",
        address: "a",
        city: "c",
        postalCode: "1",
        paymentMethod: "card",
        amountUsd: PRODUCT.totalUnits * PRODUCT.priceUsd,
        status: "paid",
      },
    });
    await db.editionUnit.updateMany({ data: { orderId: holder.id } });

    const res = await placeOrder({}, formData(orderFields({ email: user.email })));
    expect(res.status).toBe("error");
    expect(res.message).toContain("agotado");
  });
});

describe("subscribe", () => {
  it("adds a subscriber", async () => {
    const res = await subscribe({}, formData({ email: uniqueEmail() }));
    expect(res.status).toBe("success");
    expect(await db.subscriber.count()).toBe(1);
  });

  it("rejects an invalid email", async () => {
    const res = await subscribe({}, formData({ email: "bad" }));
    expect(res.status).toBe("error");
  });

  it("treats a duplicate subscription as success", async () => {
    const email = uniqueEmail();
    await subscribe({}, formData({ email }));
    const res = await subscribe({}, formData({ email }));
    expect(res.status).toBe("success");
    expect(res.message).toContain("Ya estás");
  });
});

describe("markOrderPaid", () => {
  async function seedOrder() {
    return db.order.create({
      data: {
        number: 1,
        name: "x",
        email: "x@t.dev",
        country: "US",
        address: "a",
        city: "c",
        postalCode: "1",
        paymentMethod: "card",
        amountUsd: 49.99,
        status: "reserved",
      },
    });
  }

  it("does nothing for a non-admin", async () => {
    const user = await db.user.create({ data: { name: "U", email: uniqueEmail(), role: "customer" } });
    sessionAs(user.id);
    const order = await seedOrder();

    await markOrderPaid(formData({ id: order.id }));
    const after = await db.order.findUnique({ where: { id: order.id } });
    expect(after?.status).toBe("reserved");
  });

  it("marks an order paid for an admin", async () => {
    const admin = await db.user.create({ data: { name: "A", email: uniqueEmail("boss"), role: "admin" } });
    process.env.ADMIN_EMAILS = admin.email;
    sessionAs(admin.id);
    const order = await seedOrder();

    await markOrderPaid(formData({ id: order.id }));
    const after = await db.order.findUnique({ where: { id: order.id } });
    expect(after?.status).toBe("paid");
  });
});

describe("updateProfile", () => {
  it("updates the signed-in user's name", async () => {
    const user = await db.user.create({ data: { name: "Old", email: uniqueEmail() } });
    sessionAs(user.id);

    await updateProfile(formData({ name: "New Name" }));
    const after = await db.user.findUnique({ where: { id: user.id } });
    expect(after?.name).toBe("New Name");
  });

  it("ignores a too-short name", async () => {
    const user = await db.user.create({ data: { name: "Old", email: uniqueEmail() } });
    sessionAs(user.id);

    await updateProfile(formData({ name: "A" }));
    const after = await db.user.findUnique({ where: { id: user.id } });
    expect(after?.name).toBe("Old");
  });

  it("does nothing when signed out", async () => {
    noSession();
    await updateProfile(formData({ name: "New Name" }));
    expect(await db.user.count()).toBe(0);
  });
});
