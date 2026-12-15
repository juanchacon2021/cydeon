import Stripe from "stripe";
import { PRODUCT } from "./config";

export function getStripe(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_NOT_CONFIGURED");
  }
  return new Stripe(secretKey, { maxNetworkRetries: 2 });
}

export async function createCheckoutSession(params: {
  orderId: string;
  userId: string;
  name: string;
  email: string;
  quantity: number;
  amountUsd: number;
  origin: string;
  idempotencyKey?: string;
}) {
  const stripe = getStripe();

  return stripe.checkout.sessions.create(
    {
      mode: "payment",
      customer_email: params.email,
      client_reference_id: params.userId,
      metadata: {
        orderId: params.orderId,
        userId: params.userId,
      },
      line_items: [
        {
          quantity: params.quantity,
          price_data: {
            currency: "usd",
            unit_amount: Math.round(PRODUCT.priceUsd * 100),
            product_data: {
              name: `${PRODUCT.name} — ${PRODUCT.edition}`,
              description: `${params.quantity} numbered ${params.quantity === 1 ? "piece" : "pieces"}`,
            },
          },
        },
      ],
      success_url: `${params.origin}/order/${params.orderId}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${params.origin}/checkout?payment=cancelled`,
      // Stable within a minute, so a repeated idempotency key sends identical
      // parameters. 31-32 minutes stays above Stripe's 30-minute minimum.
      expires_at: Math.floor(Date.now() / 60_000) * 60 + 32 * 60,
    },
    { idempotencyKey: params.idempotencyKey ?? `checkout_order_${params.orderId}` },
  );
}
