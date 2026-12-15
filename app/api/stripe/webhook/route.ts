import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import {
  confirmStripePayment,
  failOrCancelOrder,
} from "@/lib/orders";

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) return new NextResponse("Webhook not configured", { status: 500 });

  const rawBody = await request.text();
  const signature = (await headers()).get("stripe-signature");
  if (!signature) return new NextResponse("Missing signature", { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return new NextResponse("Invalid webhook signature", { status: 400 });
  }

  if (
    event.type !== "checkout.session.completed" &&
    event.type !== "checkout.session.async_payment_succeeded" &&
    event.type !== "checkout.session.async_payment_failed" &&
    event.type !== "checkout.session.expired"
  ) {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;

  const orderId = session.metadata?.orderId;
  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;

  if (!orderId) {
    return new NextResponse("Missing payment metadata", { status: 400 });
  }

  if (
    event.type === "checkout.session.async_payment_failed" ||
    event.type === "checkout.session.expired"
  ) {
    await failOrCancelOrder({
      eventId: event.id,
      eventType: event.type,
      orderId,
      sessionId: session.id,
      status: event.type === "checkout.session.expired" ? "expired" : "cancelled",
    });
    return NextResponse.json({ received: true });
  }

  if (session.payment_status !== "paid" || !paymentIntentId) {
    return NextResponse.json({ received: true });
  }

  try {
    await confirmStripePayment({
      eventId: event.id,
      eventType: event.type,
      orderId,
      paymentIntentId,
      amountReceivedCents: session.amount_total ?? 0,
      currency: session.currency ?? "",
    });
  } catch (error) {
    console.error("Stripe webhook payment confirmation failed", error);
    return new NextResponse("Payment confirmation failed", { status: 500 });
  }

  return NextResponse.json({ received: true });
}
