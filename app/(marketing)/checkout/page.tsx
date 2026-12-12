import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { getInventory } from "@/lib/orders";
import { withSession } from "@/lib/users";
import { getBcvUsdRate, getCustomerRegion } from "@/lib/location";

export const metadata: Metadata = {
  title: "Pago — CYDEON",
};

function CheckoutFallback() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6">
      <p className="font-serif text-lg tracking-[0.2em] text-gray">
        Preparando tu pago…
      </p>
    </div>
  );
}

async function Checkout() {
  return withSession(async (user) => {
    if (!user) redirect("/login?next=/checkout");
    if (user.role === "admin") redirect("/admin");
    if (!user.emailVerified) redirect("/verify-email");

    const inventory = await getInventory();
    const region = await getCustomerRegion();
    const bcvUsdRate = region === "VE" ? await getBcvUsdRate() : null;

    return (
      <CheckoutForm
        remaining={inventory.remaining}
        soldOut={inventory.soldOut}
        defaultName={user.name}
        defaultEmail={user.email}
        region={region}
        bcvUsdRate={bcvUsdRate}
      />
    );
  });
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutFallback />}>
      <Checkout />
    </Suspense>
  );
}
