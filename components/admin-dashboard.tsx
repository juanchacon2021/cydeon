import { getInventory, getOrders } from "@/lib/orders";
import { getSubscribers } from "@/lib/subscribers";
import { PRODUCT } from "@/lib/config";
import { formatUsd, padNumber } from "@/lib/format";
import { adminLogout } from "@/lib/actions";

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export async function AdminDashboard() {
  const [inventory, orders, subscribers] = await Promise.all([
    getInventory(),
    getOrders(),
    getSubscribers(),
  ]);

  const revenue = orders.reduce((sum, order) => sum + order.amountUsd, 0);

  return (
    <div className="mx-auto max-w-6xl px-6 py-14 sm:px-10 lg:px-16">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-goldhair pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold-soft">
            CYDEON — Admin
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-cream">
            Dashboard
          </h1>
        </div>
        <form action={adminLogout}>
          <button
            type="submit"
            className="btn btn-ghost h-9 w-[120px] justify-center px-4 text-[10px]"
          >
            Log out
          </button>
        </form>
      </header>

      {/* Summary */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-goldline bg-surface p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-gold-soft">
            Remaining
          </p>
          <p className="mt-2 font-serif text-3xl font-medium text-gold-metal">
            {inventory.remaining}
            <span className="text-lg text-gray"> / {PRODUCT.totalUnits}</span>
          </p>
        </div>
        <div className="border border-goldline bg-surface p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-gold-soft">
            Units sold
          </p>
          <p className="mt-2 font-serif text-3xl font-medium text-cream">
            {inventory.sold}
          </p>
        </div>
        <div className="border border-goldline bg-surface p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-gold-soft">
            Subscribers
          </p>
          <p className="mt-2 font-serif text-3xl font-medium text-cream">
            {subscribers.length}
          </p>
        </div>
        <div className="border border-goldline bg-surface p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-gold-soft">
            Revenue
          </p>
          <p className="mt-2 font-serif text-3xl font-medium text-cream">
            {formatUsd(revenue)}
          </p>
        </div>
      </div>

      {/* Orders */}
      <section className="mt-10">
        <h2 className="font-serif text-xl font-medium text-cream">Orders</h2>
        {orders.length === 0 ? (
          <p className="mt-4 text-sm text-gray">No orders yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto border border-goldline">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-surface text-[11px] uppercase tracking-[0.14em] text-gold-soft">
                <tr>
                  <th className="px-4 py-3">Number</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-goldhair">
                {orders.map((order) => (
                  <tr key={order.id} className="text-gray">
                    <td className="px-4 py-3 font-serif text-gold-light">
                      #{padNumber(order.number)}
                    </td>
                    <td className="px-4 py-3 text-cream">{order.name}</td>
                    <td className="px-4 py-3">{order.email}</td>
                    <td className="px-4 py-3">{order.quantity}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatUsd(order.amountUsd)}
                    </td>
                    <td className="px-4 py-3 capitalize">{order.paymentMethod}</td>
                    <td className="px-4 py-3">{formatDate(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Subscribers */}
      <section className="mt-10">
        <h2 className="font-serif text-xl font-medium text-cream">Subscribers</h2>
        {subscribers.length === 0 ? (
          <p className="mt-4 text-sm text-gray">No subscribers yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto border border-goldline">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="bg-surface text-[11px] uppercase tracking-[0.14em] text-gold-soft">
                <tr>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-goldhair">
                {subscribers.map((subscriber) => (
                  <tr key={subscriber.id} className="text-gray">
                    <td className="px-4 py-3 text-cream">{subscriber.email}</td>
                    <td className="px-4 py-3">{formatDate(subscriber.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
