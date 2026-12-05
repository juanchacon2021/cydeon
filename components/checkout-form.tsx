"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { placeOrder, type PlaceOrderState } from "@/lib/actions";
import { PRODUCT } from "@/lib/config";
import { formatUsd } from "@/lib/format";
import { CapVisual } from "./cap-visual";

const inputClass =
  "h-11 w-full border border-goldline bg-black px-4 text-sm text-cream placeholder:text-gray-soft focus:border-gold focus:outline-none";
const labelClass =
  "mb-1.5 block text-[11px] uppercase tracking-[0.14em] text-gold-soft";

type CheckoutFormProps = {
  remaining: number;
  soldOut: boolean;
  defaultName: string;
  defaultEmail: string;
};

export function CheckoutForm({
  remaining,
  soldOut,
  defaultName,
  defaultEmail,
}: CheckoutFormProps) {
  const [state, formAction, pending] = useActionState<PlaceOrderState, FormData>(
    placeOrder,
    {},
  );
  const [quantity, setQuantity] = useState(1);
  const maxQty = Math.max(1, Math.min(PRODUCT.maxPerOrder, remaining));
  const total = quantity * PRODUCT.priceUsd;

  return (
    <div className="mx-auto max-w-6xl px-6 py-16 sm:px-10 lg:px-16">
      <header className="mb-12 text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-gold-soft">
          Drop 001 · Secure checkout
        </p>
        <h1 className="mt-3 font-serif text-4xl font-medium text-cream sm:text-5xl">
          Reserve your piece
        </h1>
        <p className="mt-3 text-sm text-gray">
          Your number is assigned in order of purchase.
        </p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <form action={formAction} className="space-y-10">
          {/* Shipping */}
          <section>
            <h2 className="mb-5 font-serif text-xl font-medium text-cream">
              Shipping
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="name" className={labelClass}>
                  Full name
                </label>
                <input
                  id="name"
                  name="name"
                  required
                  autoComplete="name"
                  defaultValue={defaultName}
                  placeholder="Jane Founder"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="email" className={labelClass}>
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  defaultValue={defaultEmail}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="country" className={labelClass}>
                  Country
                </label>
                <input
                  id="country"
                  name="country"
                  required
                  autoComplete="country-name"
                  placeholder="United States"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="postalCode" className={labelClass}>
                  Postal code
                </label>
                <input
                  id="postalCode"
                  name="postalCode"
                  required
                  autoComplete="postal-code"
                  placeholder="10001"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="address" className={labelClass}>
                  Address
                </label>
                <input
                  id="address"
                  name="address"
                  required
                  autoComplete="street-address"
                  placeholder="123 Founder Ave"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="city" className={labelClass}>
                  City
                </label>
                <input
                  id="city"
                  name="city"
                  required
                  autoComplete="address-level2"
                  placeholder="New York"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Payment */}
          <section>
            <h2 className="mb-5 font-serif text-xl font-medium text-cream">
              Payment method
            </h2>
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-3 border border-goldline bg-surface px-4 py-3 transition-colors has-[:checked]:border-gold">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="card"
                  defaultChecked
                  className="accent-[#c9a15b]"
                />
                <span className="flex-1 text-sm text-cream">Card (Stripe)</span>
                <span className="text-xs text-gray-soft">Visa · MC · Amex</span>
              </label>
              <label className="flex cursor-pointer items-center gap-3 border border-goldline bg-surface px-4 py-3 transition-colors has-[:checked]:border-gold">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="paypal"
                  className="accent-[#c9a15b]"
                />
                <span className="flex-1 text-sm text-cream">PayPal</span>
                <span className="text-xs text-gray-soft">Coming soon</span>
              </label>
            </div>

            <p className="mt-4 border border-goldline bg-gold/[0.04] px-4 py-3 text-xs leading-relaxed text-gray">
              Payments are being configured (Stripe &amp; PayPal). Placing your
              order reserves your exclusive number now — we will email you to
              complete payment before shipping.
            </p>
          </section>

          <input type="hidden" name="quantity" value={quantity} />

          {state?.status === "error" && (
            <p
              role="alert"
              className="border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {state.message}
            </p>
          )}

          <button
            type="submit"
            disabled={pending || soldOut}
            className="btn btn-solid h-12 w-full justify-center px-6 text-[12px] disabled:opacity-40"
          >
            {pending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : soldOut ? (
              "Sold out"
            ) : (
              <>
                Reserve {quantity > 1 ? `${quantity} pieces` : "your piece"} —{" "}
                {formatUsd(total)}
              </>
            )}
          </button>
        </form>

        {/* Order summary */}
        <aside className="h-fit border border-goldline bg-surface p-6">
          <h2 className="font-serif text-xl font-medium text-cream">
            Order summary
          </h2>

          <div className="mt-5 flex gap-4">
            <CapVisual className="h-20 w-20 shrink-0" />
            <div className="flex-1">
              <p className="font-serif text-lg font-medium text-cream">
                {PRODUCT.name}
              </p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-gold-soft">
                {PRODUCT.edition}
              </p>
              <div className="mt-3 inline-flex items-center border border-goldline">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={soldOut}
                  className="px-3 py-1.5 text-gray transition-colors hover:text-gold-light disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="w-9 text-center text-sm tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={soldOut || quantity >= maxQty}
                  className="px-3 py-1.5 text-gray transition-colors hover:text-gold-light disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-goldhair pt-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray">Unit price</dt>
              <dd className="tabular-nums text-cream">
                {formatUsd(PRODUCT.priceUsd)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray">Quantity</dt>
              <dd className="tabular-nums text-cream">{quantity}</dd>
            </div>
            <div className="flex justify-between border-t border-goldhair pt-3 text-base">
              <dt className="text-cream">Total</dt>
              <dd className="font-medium tabular-nums text-gold-light">
                {formatUsd(total)}
              </dd>
            </div>
          </dl>

          <p className="mt-5 text-xs leading-relaxed text-gray">
            {soldOut
              ? "DROP 001 is sold out."
              : `${remaining} of ${PRODUCT.totalUnits} pieces remaining.`}
            &nbsp;Numbered individually, never reproduced.
          </p>
        </aside>
      </div>

      <p className="mt-10 text-center text-xs text-gray-soft">
        <Link href="/#collection" className="transition-colors hover:text-gold-light">
          ← Back to the collection
        </Link>
      </p>
    </div>
  );
}
