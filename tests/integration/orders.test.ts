import { describe, it, expect, beforeEach } from "vitest";
import {
  createOrder,
  getInventory,
  getDailySales,
  updateOrderStatus,
  getOrders,
  getOrdersByUser,
} from "@/lib/orders";
import { db } from "@/lib/db";
import { PRODUCT } from "@/lib/config";
import { resetDb, uniqueEmail } from "../helpers/db";

beforeEach(async () => {
  await resetDb();
});

function baseInput(overrides: Partial<Parameters<typeof createOrder>[0]> = {}) {
  return {
    name: "Buyer",
    email: uniqueEmail(),
    country: "US",
    address: "123 Ave",
    city: "NY",
    postalCode: "10001",
    paymentMethod: "card",
    quantity: 1,
    ...overrides,
  };
}

describe("orders (integration)", () => {
  it("creates an order with the next number and correct amount", async () => {
    const order = await createOrder(baseInput({ quantity: 2 }));
    expect(order.number).toBe(1);
    expect(order.quantity).toBe(2);
    expect(order.amountUsd).toBe(2 * PRODUCT.priceUsd);
    expect(order.status).toBe("reserved");
  });

  it("rejects an invalid quantity", async () => {
    await expect(createOrder(baseInput({ quantity: 0 }))).rejects.toThrow("INVALID_QUANTITY");
    await expect(
      createOrder(baseInput({ quantity: PRODUCT.maxPerOrder + 1 })),
    ).rejects.toThrow("INVALID_QUANTITY");
  });

  it("rejects when sold out but still allows the final remaining piece", async () => {
    // 33 orders × 3 units = 99 sold, leaving exactly 1.
    await db.order.createMany({
      data: Array.from({ length: 33 }, (_, i) => ({
        number: i + 1,
        quantity: 3,
        name: "x",
        email: `x${i}@test.dev`,
        country: "US",
        address: "a",
        city: "c",
        postalCode: "1",
        paymentMethod: "card",
        amountUsd: 3 * PRODUCT.priceUsd,
      })),
    });

    const orders = await db.order.findMany({ orderBy: { createdAt: "asc" } });
    await db.editionUnit.updateMany({
      where: { number: { gte: 1, lte: 99 } },
      data: { orderId: orders[0].id },
    });

    expect((await getInventory()).remaining).toBe(1);
    await expect(createOrder(baseInput({ quantity: 2 }))).rejects.toThrow("SOLD_OUT");

    const last = await createOrder(baseInput({ quantity: 1 }));
    expect(last.number).toBe(100);
  }, 20_000);

  it("getInventory reports sold, remaining and soldOut", async () => {
    expect((await getInventory()).sold).toBe(0);
    await createOrder(baseInput({ quantity: 2 }));

    const inv = await getInventory();
    expect(inv.sold).toBe(2);
    expect(inv.remaining).toBe(PRODUCT.totalUnits - 2);
    expect(inv.soldOut).toBe(false);
  });

  it("getDailySales buckets units and revenue over the last N days", async () => {
    await createOrder(baseInput({ quantity: 2, status: "paid" }));
    const sales = await getDailySales(14);
    expect(sales).toHaveLength(14);

    const last = sales[sales.length - 1];
    expect(last.count).toBe(2);
    expect(last.revenue).toBe(2 * PRODUCT.priceUsd);
  });

  it("updateOrderStatus changes the status", async () => {
    const order = await createOrder(baseInput());
    await updateOrderStatus(order.id, "paid");
    const updated = await db.order.findUnique({ where: { id: order.id } });
    expect(updated?.status).toBe("paid");
  });

  it("getOrders returns orders newest first", async () => {
    const a = await createOrder(baseInput());
    const b = await createOrder(baseInput());
    const orders = await getOrders();
    expect(orders.map((o) => o.id)).toEqual([b.id, a.id]);
  });

  it("getOrdersByUser filters to a single user", async () => {
    const userA = await db.user.create({ data: { name: "A", email: uniqueEmail("a") } });
    const userB = await db.user.create({ data: { name: "B", email: uniqueEmail("b") } });

    const orderA = await createOrder(baseInput({ email: userA.email, userId: userA.id }));
    await createOrder(baseInput({ email: userB.email, userId: userB.id }));

    const listA = await getOrdersByUser(userA.id);
    expect(listA.map((o) => o.id)).toEqual([orderA.id]);
  });
});
