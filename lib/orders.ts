// Server-only data access for orders (backed by Prisma).

import type { Prisma } from "@prisma/client";
import { io } from "next/cache";
import { db, withTransaction } from "./db";
import { PRODUCT } from "./config";
import { runWithContext, SERVICE_CONTEXT, ADMIN_CONTEXT } from "./request-context";

const ACTIVE = ["reserved", "pending", "pending_verification", "paid"];
const RELEASED = ["expired", "cancelled", "refund_required"];
const MAX_PENDING_MANUAL = 2;
const MAX_ATTEMPTS = 8;

// Raw queries report a serialization failure as P2010 instead of P2034.
function isWriteConflict(code: string | undefined, error: unknown) {
  return code === "P2034" || (code === "P2010" && String(error).includes("40001"));
}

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

// Card orders get extra time in "pending" so a slightly late webhook can arrive.
function expireReservations(tx: Pick<Prisma.TransactionClient, "$executeRaw">) {
  return tx.$executeRaw`
    UPDATE "Order"
    SET "status" = 'expired'
    WHERE ("status" = 'reserved' AND "reservationExpiresAt" < CURRENT_TIMESTAMP)
       OR ("status" = 'pending' AND "paymentMethod" = 'card'
           AND "reservationExpiresAt" < CURRENT_TIMESTAMP - INTERVAL '15 minutes')
  `;
}

/** Frees units held by dead orders and returns up to `quantity` free numbers. */
async function findFreeUnits(tx: Prisma.TransactionClient, quantity: number) {
  await tx.editionUnit.updateMany({
    where: { order: { status: { in: RELEASED } } },
    data: { orderId: null },
  });
  const units = await tx.editionUnit.findMany({
    where: { orderId: null },
    orderBy: { number: "asc" },
    take: quantity,
  });
  return units.map((unit) => unit.number);
}

function claimUnits(tx: Prisma.TransactionClient, numbers: number[], orderId: string) {
  return tx.editionUnit.updateMany({
    where: { number: { in: numbers } },
    data: { orderId },
  });
}

export async function getInventory(): Promise<Inventory> {
  // Live stock: must run at request time, never during prerendering.
  await io();

  // Public info: counts only (service context bypasses RLS).
  const { sold, next } = await runWithContext(SERVICE_CONTEXT, () =>
    withTransaction(async (tx) => {
      await expireReservations(tx);
      return {
        sold: await tx.editionUnit.count({
          where: { order: { status: { in: ACTIVE } } },
        }),
        next: await tx.editionUnit.findFirst({
          where: { OR: [{ orderId: null }, { order: { status: { in: RELEASED } } }] },
          orderBy: { number: "asc" },
        }),
      };
    }),
  );
  const remaining = Math.max(0, PRODUCT.totalUnits - sold);

  return {
    total: PRODUCT.totalUnits,
    sold,
    remaining,
    soldOut: remaining === 0,
    nextNumber: next?.number ?? null,
  };
}

export async function createOrder(input: NewOrderInput) {
  if (
    !Number.isInteger(input.quantity) ||
    input.quantity < 1 ||
    input.quantity > PRODUCT.maxPerOrder
  ) {
    throw new Error("INVALID_QUANTITY");
  }

  // Serializable transaction: two checkouts cannot claim the same unit.
  return runWithContext(SERVICE_CONTEXT, async () => {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      try {
        return await withTransaction(
          async (tx) => {
            await expireReservations(tx);

            if (input.status === "pending_verification" && input.userId) {
              const waiting = await tx.order.count({
                where: { userId: input.userId, status: "pending_verification" },
              });
              if (waiting >= MAX_PENDING_MANUAL) throw new Error("TOO_MANY_PENDING");
            }

            const numbers = await findFreeUnits(tx, input.quantity);
            if (numbers.length < input.quantity) throw new Error("SOLD_OUT");

            const order = await tx.order.create({
              data: {
                number: numbers[0],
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
            await claimUnits(tx, numbers, order.id);
            return order;
          },
          { isolationLevel: "Serializable" },
        );
      } catch (error) {
        const code = error instanceof Error && "code" in error
          ? (error as { code?: string }).code
          : undefined;
        if (!isWriteConflict(code, error)) throw error;
        // Random pause so competing checkouts don't collide again.
        await new Promise((done) => setTimeout(done, Math.random() * 100 * (attempt + 1)));
      }
    }

    throw new Error("CONFLICT_RETRY");
  });
}

export async function attachStripeCheckoutSession(orderId: string, sessionId: string) {
  return runWithContext(SERVICE_CONTEXT, () =>
    db.order.update({
      // Never revive an order that expired while the session was being created.
      where: { id: orderId, status: { in: ["reserved", "pending"] } },
      data: {
        stripeCheckoutSessionId: sessionId,
        status: "pending",
        reservationExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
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
    withTransaction(async (tx) => {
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

      if (order.status === "paid") {
        const secondCharge = order.stripePaymentIntentId !== params.paymentIntentId;
        if (secondCharge) {
          console.error(`[stripe] second charge, refund ${params.paymentIntentId}`);
        }
        return { duplicate: !secondCharge, needsRefund: secondCharge };
      }

      // A late payment may arrive after the units were given to someone else.
      const held = await tx.editionUnit.count({ where: { orderId: order.id } });
      const missing = order.quantity - held;
      let needsRefund = false;
      if (missing > 0) {
        const numbers = await findFreeUnits(tx, missing);
        needsRefund = numbers.length < missing;
        if (!needsRefund) await claimUnits(tx, numbers, order.id);
      }

      const units = await tx.editionUnit.findMany({
        where: { orderId: order.id },
        orderBy: { number: "asc" },
        take: 1,
      });

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: needsRefund ? "refund_required" : "paid",
          number: units[0]?.number ?? order.number,
          stripePaymentIntentId: params.paymentIntentId,
          paidAt: new Date(),
        },
      });
      if (needsRefund) {
        console.error(`[stripe] sold out, refund ${params.paymentIntentId}`);
      }

      return { duplicate: false, needsRefund };
    }, { isolationLevel: "Serializable" }),
  );
}

export async function getOrderById(id: string) {
  return db.order.findUnique({
    where: { id },
    include: { units: { orderBy: { number: "asc" } } },
  });
}

export async function getOrders() {
  return runWithContext(ADMIN_CONTEXT, () =>
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      include: { units: { orderBy: { number: "asc" } } },
    }),
  );
}

export async function getOrdersByUser(userId: string) {
  return runWithContext({ uid: userId, role: null }, () =>
    db.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { units: { orderBy: { number: "asc" } } },
    }),
  );
}

export type DailySale = { date: string; count: number; revenue: number };

/** Units + revenue per day for the last `days` days (for the admin chart). */
export async function getDailySales(days = 14): Promise<DailySale[]> {
  const orders = await runWithContext(ADMIN_CONTEXT, () =>
    db.order.findMany({
      where: { status: "paid" },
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

export async function updateOrderStatus(id: string, status: "paid" | "cancelled") {
  return runWithContext(ADMIN_CONTEXT, async () => {
    // Only open orders can change; an expired or cancelled one may have lost its units.
    const { count } = await db.order.updateMany({
      where: { id, status: { in: ["reserved", "pending", "pending_verification"] } },
      data: { status, paidAt: status === "paid" ? new Date() : null },
    });
    if (count === 0) throw new Error("INVALID_TRANSITION");
    return db.order.findUniqueOrThrow({ where: { id } });
  });
}

export async function failOrCancelOrder(params: {
  eventId: string;
  eventType: string;
  orderId: string;
  sessionId: string;
  status: "cancelled" | "expired";
}) {
  return runWithContext(SERVICE_CONTEXT, () =>
    withTransaction(async (tx) => {
      const existingEvent = await tx.stripeEvent.findUnique({
        where: { id: params.eventId },
      });
      if (existingEvent) return { duplicate: true };

      await tx.stripeEvent.create({
        data: { id: params.eventId, type: params.eventType },
      });

      await tx.order.updateMany({
        where: {
          id: params.orderId,
          status: { in: ["reserved", "pending"] },
          // Ignore events from an older session of the same order.
          OR: [
            { stripeCheckoutSessionId: params.sessionId },
            { stripeCheckoutSessionId: null },
          ],
        },
        data: { status: params.status },
      });

      return { duplicate: false };
    }),
  );
}
