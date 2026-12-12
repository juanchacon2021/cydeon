import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { runWithContext } from "@/lib/request-context";
import { resetDb, uniqueEmail } from "../helpers/db";

beforeEach(async () => {
  await resetDb();
});

async function seedUserAndOrder(prefix: string) {
  const user = await db.user.create({ data: { name: prefix, email: uniqueEmail(prefix) } });
  await db.order.create({
    data: {
      number: 1,
      name: prefix,
      email: user.email,
      country: "US",
      address: "x",
      city: "x",
      postalCode: "1",
      paymentMethod: "card",
      amountUsd: 49.99,
      userId: user.id,
    },
  });
  return user;
}

describe("row level security", () => {
  it("scopes order reads to the current user", async () => {
    const a = await seedUserAndOrder("a");
    const b = await seedUserAndOrder("b");

    const ordersA = await runWithContext({ uid: a.id, role: "customer" }, () =>
      db.order.findMany(),
    );
    const ordersB = await runWithContext({ uid: b.id, role: "customer" }, () =>
      db.order.findMany(),
    );

    expect(ordersA.map((o) => o.userId)).toEqual([a.id]);
    expect(ordersB.map((o) => o.userId)).toEqual([b.id]);
  });

  it("denies reads for an anonymous context", async () => {
    await seedUserAndOrder("a");

    const anon = await runWithContext({ uid: null, role: null }, () =>
      db.order.findMany(),
    );
    expect(anon).toEqual([]);
  });

  it("lets an admin read all rows", async () => {
    await seedUserAndOrder("a");
    await seedUserAndOrder("b");

    const all = await runWithContext({ uid: null, role: "admin" }, () =>
      db.order.findMany(),
    );
    expect(all).toHaveLength(2);
  });

  it("prevents updating another user's row", async () => {
    const a = await seedUserAndOrder("a");
    const b = await db.user.create({ data: { name: "b", email: uniqueEmail("b") } });

    // a attempts to update b's name — should affect zero rows.
    await runWithContext({ uid: a.id, role: "customer" }, () =>
      db.user.update({ where: { id: b.id }, data: { name: "HACKED" } }),
    ).catch(() => null); // RLS makes the row invisible to the UPDATE, so 0 rows change

    const freshB = await db.user.findUnique({ where: { id: b.id } });
    expect(freshB?.name).toBe("b");
  });
});
