// Server-only data access for orders (backed by Prisma).

import { db } from "./db";
import { PRODUCT } from "./config";
import { runWithContext, SERVICE_CONTEXT, ADMIN_CONTEXT } from "./request-context";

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
  status?: string;
  paymentReference?: string;
  bcvUsdRate?: number;
  amountVes?: number;
  shippingMethod?: string;
  shippingAgency?: string;
  shippingState?: string;
  shippingMunicipality?: string;
  shippingAddress?: string;
  shippingReference?: string;
  nationalId?: string;
  phone?: string;
};

export async function getInventory(): Promise<Inventory> {
  // Public info: aggregate only active inventory (service context bypasses RLS).
  const aggregate = await runWithContext(SERVICE_CONTEXT, async () => {
    await db.$executeRaw`
      UPDATE "Order"
      SET "status" = 'expired'
      WHERE "status" = 'reserved'
        AND "reservationExpiresAt" < CURRENT_TIMESTAMP
    `;

    return db.order.aggregate({
      where: { status: { in: ["reserved", "pending", "pending_verification", "paid"] } },
      _sum: { quantity: true },
    });
  });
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
  if (input.quantity < 1 || input.quantity > PRODUCT.maxPerOrder) {
    throw new Error("INVALID_QUANTITY");
  }

  // Serializable inventory allocation prevents concurrent checkouts from
  // assigning overlapping piece ranges. Expired reservations are released.
  return runWithContext(SERVICE_CONTEXT, async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await db.$transaction(
          async (tx) => {
            await tx.$executeRaw`
              UPDATE "Order"
              SET "status" = 'expired'
              WHERE "status" = 'reserved'
                AND "reservationExpiresAt" < CURRENT_TIMESTAMP
            `;

            const aggregate = await tx.order.aggregate({
              where: {
                status: { in: ["reserved", "pending", "pending_verification", "paid"] },
              },
              _sum: { quantity: true },
            });

            const sold = aggregate._sum.quantity ?? 0;
            const startNumber = sold + 1;

            if (startNumber + input.quantity - 1 > PRODUCT.totalUnits) {
              throw new Error("SOLD_OUT");
            }

            return tx.order.create({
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
                status: input.status ?? "reserved",
                amountUsd: input.quantity * PRODUCT.priceUsd,
                currency: "usd",
                paymentReference: input.paymentReference,
                bcvUsdRate: input.bcvUsdRate,
                amountVes: input.amountVes,
                shippingMethod: input.shippingMethod,
                shippingAgency: input.shippingAgency,
                shippingState: input.shippingState,
                shippingMunicipality: input.shippingMunicipality,
                shippingAddress: input.shippingAddress,
                shippingReference: input.shippingReference,
                reservationExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
                userId: input.userId ?? null,
                nationalId: input.nationalId,
                phone: input.phone,
              },
            });
          },
          { isolationLevel: "Serializable" },
        );
      } catch (error) {
        const code = error instanceof Error && "code" in error
          ? (error as { code?: string }).code
          : undefined;
        if (code !== "P2034") throw error;
      }
    }

    throw new Error("CONFLICT_RETRY");
  });
}

export async function attachStripeCheckoutSession(orderId: string, sessionId: string) {
  return runWithContext(SERVICE_CONTEXT, () =>
    db.order.update({
      where: { id: orderId },
      data: { stripeCheckoutSessionId: sessionId, status: "pending" },
    }),
  );
}

export async function confirmStripePayment(params: {
  eventId: string;
  eventType: string;
  orderId: string;
  paymentIntentId: string;
  amountReceivedCents: number;
  currency: string;
}) {
  return runWithContext(SERVICE_CONTEXT, () =>
    db.$transaction(async (tx) => {
      const existingEvent = await tx.stripeEvent.findUnique({
        where: { id: params.eventId },
      });
      if (existingEvent) return { duplicate: true };

      const order = await tx.order.findUnique({ where: { id: params.orderId } });
      if (!order) throw new Error("ORDER_NOT_FOUND");

      if (
        params.amountReceivedCents !== Math.round(order.amountUsd * 100) ||
        params.currency.toLowerCase() !== "usd"
      ) {
        throw new Error("PAYMENT_AMOUNT_MISMATCH");
      }

      await tx.stripeEvent.upsert({
        where: { id: params.eventId },
        create: { id: params.eventId, type: params.eventType },
        update: { type: params.eventType },
      });

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "paid",
          stripePaymentIntentId: params.paymentIntentId,
          paidAt: new Date(),
        },
      });

      return { duplicate: false };
    }),
  );
}

export async function getOrderById(id: string) {
  return db.order.findUnique({ where: { id } });
}

export async function getOrders() {
  return runWithContext(ADMIN_CONTEXT, () =>
    db.order.findMany({ orderBy: { createdAt: "desc" } }),
  );
}

export async function getOrdersByUser(userId: string) {
  return runWithContext({ uid: userId, role: null }, () =>
    db.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    }),
  );
}

export type DailySale = { date: string; count: number; revenue: number };

/** Units + revenue per day for the last `days` days (for the admin chart). */
export async function getDailySales(days = 14): Promise<DailySale[]> {
  const orders = await runWithContext(ADMIN_CONTEXT, () =>
    db.order.findMany({
      orderBy: { createdAt: "asc" },
      select: { createdAt: true, amountUsd: true, quantity: true },
    }),
  );

  const now = new Date();
  const buckets: string[] = [];
  const map = new Map<string, { count: number; revenue: number }>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    buckets.push(key);
    map.set(key, { count: 0, revenue: 0 });
  }

  for (const order of orders) {
    const key = order.createdAt.toISOString().slice(0, 10);
    if (map.has(key)) {
      const entry = map.get(key)!;
      entry.count += order.quantity;
      entry.revenue += order.amountUsd;
    }
  }

  return buckets.map((date) => ({ date, ...map.get(date)! }));
}

export async function updateOrderStatus(id: string, status: string) {
  return runWithContext(ADMIN_CONTEXT, () =>
    db.order.update({ where: { id }, data: { status } }),
  );
}

export async function failOrCancelOrder(params: {
  eventId: string;
  eventType: string;
  orderId: string;
  status: "cancelled" | "expired";
}) {
  return runWithContext(SERVICE_CONTEXT, () =>
    db.$transaction(async (tx) => {
      const existingEvent = await tx.stripeEvent.findUnique({
        where: { id: params.eventId },
      });
      if (existingEvent) return { duplicate: true };

      await tx.stripeEvent.create({
        data: { id: params.eventId, type: params.eventType },
      });

      await tx.order.updateMany({
        where: { id: params.orderId, status: { in: ["reserved", "pending", "pending_verification"] } },
        data: { status: params.status },
      });

      return { duplicate: false };
    }),
  );
}
