import { NextRequest } from "next/server";
import { attachStripeCheckoutSession, getOrderById } from "@/lib/orders";
import { createCheckoutSession, getStripe } from "@/lib/stripe";
import { withSession } from "@/lib/users";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  return withSession(async (user) => {
    if (!user) {
      return Response.redirect(new URL("/login?next=/account", process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"));
    }

    const order = await getOrderById(id);
    if (
      !order ||
      order.userId !== user.id ||
      (order.status !== "reserved" && order.status !== "pending")
    ) {
      return Response.redirect(new URL("/account", process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"));
    }

    if (order.paymentMethod !== "card") {
      return Response.redirect(new URL(`/order/${order.id}`, process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"));
    }

    const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

    try {
      if (order.stripeCheckoutSessionId) {
        const existing = await getStripe().checkout.sessions.retrieve(order.stripeCheckoutSessionId);
        if (existing.status === "open" && existing.url) {
          return Response.redirect(existing.url);
        }
        // Already paid, webhook still on its way: a new session would charge twice.
        if (existing.status === "complete") {
          return Response.redirect(new URL(`/order/${order.id}?payment=success`, origin));
        }
      }

      const session = await createCheckoutSession({
        orderId: order.id,
        userId: user.id,
        name: order.name,
        email: order.email,
        quantity: order.quantity,
        amountUsd: order.amountUsd,
        origin,
        // Same key for double clicks, so Stripe can't open two sessions at once.
        idempotencyKey: `checkout_order_${order.id}_${order.stripeCheckoutSessionId ?? "first"}_${Math.floor(Date.now() / 60_000)}`,
      });

      if (!session.url) {
        return Response.redirect(new URL("/account?payment=error", origin));
      }

      await attachStripeCheckoutSession(order.id, session.id);
      return Response.redirect(session.url);
    } catch (error) {
      console.error("[CYDEON] Could not resume Stripe checkout:", error);
      return Response.redirect(new URL("/account?payment=error", origin));
    }
  });
}
