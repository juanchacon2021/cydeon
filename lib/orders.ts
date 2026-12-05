// Server-only data access for orders (backed by Prisma).

import { db } from "./db";
import { PRODUCT } from "./config";

export type Inventory = {
  total: number;
  sold: number;
  remaining: number;
  soldOut: boolean;
  nextNumber: number | null;
};

export type NewOrderInput = {
  name: string;
  email: string;
  country: string;
  address: string;
  city: string;
  postalCode: string;
  paymentMethod: string;
  quantity: number;
  userId?: string;
};

export async function getInventory(): Promise<Inventory> {
  const aggregate = await db.order.aggregate({ _sum: { quantity: true } });
  const sold = aggregate._sum.quantity ?? 0;
  const remaining = Math.max(0, PRODUCT.totalUnits - sold);

  return {
    total: PRODUCT.totalUnits,
    sold,
    remaining,
    soldOut: remaining === 0,
    nextNumber: remaining > 0 ? sold + 1 : null,
  };
}

export async function createOrder(input: NewOrderInput) {
  const aggregate = await db.order.aggregate({ _sum: { quantity: true } });
  const sold = aggregate._sum.quantity ?? 0;
  const startNumber = sold + 1;

  if (input.quantity < 1 || input.quantity > PRODUCT.maxPerOrder) {
    throw new Error("INVALID_QUANTITY");
  }

  if (startNumber + input.quantity - 1 > PRODUCT.totalUnits) {
    throw new Error("SOLD_OUT");
  }

  // NOTE: for production, wrap the "read aggregate + create" in a transaction
  // (and/or a unique constraint on `number`) to avoid a race under concurrency.
  return db.order.create({
    data: {
      number: startNumber,
      quantity: input.quantity,
      name: input.name,
      email: input.email,
      country: input.country,
      address: input.address,
      city: input.city,
      postalCode: input.postalCode,
      paymentMethod: input.paymentMethod,
      status: "reserved",
      amountUsd: input.quantity * PRODUCT.priceUsd,
      userId: input.userId ?? null,
    },
  });
}

export async function getOrderById(id: string) {
  return db.order.findUnique({ where: { id } });
}

export async function getOrders() {
  return db.order.findMany({ orderBy: { createdAt: "desc" } });
}

export async function getOrdersByUser(userId: string) {
  return db.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}
