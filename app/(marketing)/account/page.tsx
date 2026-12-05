import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/users";
import { getOrdersByUser } from "@/lib/orders";
import { PRODUCT } from "@/lib/config";
import { formatUsd, padNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Account — CYDEON",
};

function AccountFallback() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6">
      <p className="font-serif text-lg tracking-[0.2em] text-gray">Loading…</p>
    </div>
  );
}

async function AccountContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  const orders = await getOrdersByUser(user.id);

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 sm:px-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-goldhair pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold-soft">
            My account
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-cream">
            {user.name}
          </h1>
          <p className="mt-1 text-sm text-gray">{user.email}</p>
        </div>
        <form action="/api/auth/logout" method="POST">
          <button
            type="submit"
            className="btn btn-ghost h-9 w-[110px] justify-center px-4 text-[10px]"
          >
            Log out
          </button>
        </form>
      </header>

      <section className="mt-10">
        <h2 className="font-serif text-xl font-medium text-cream">Your pieces</h2>

        {orders.length === 0 ? (
          <p className="mt-4 text-sm text-gray">
            You have no pieces yet.{" "}
            <Link href="/#collection" className="text-gold-light hover:underline">
              Claim yours
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-goldhair border border-goldline">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div>
                  <p className="font-serif text-lg text-gold-light">
                    Owner #{padNumber(order.number)}
                  </p>
                  <p className="text-xs text-gray-soft">
                    {new Date(order.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-cream">
                    {PRODUCT.name} · ×{order.quantity}
                  </p>
                  <p className="text-sm text-gray-soft">
                    {formatUsd(order.amountUsd)} ·{" "}
                    <span className="capitalize">{order.status}</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-10 text-center text-xs text-gray-soft">
        <Link href="/" className="transition-colors hover:text-gold-light">
          ← Back to CYDEON
        </Link>
      </p>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountFallback />}>
      <AccountContent />
    </Suspense>
  );
}
