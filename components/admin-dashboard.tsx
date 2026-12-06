import { getDailySales, getInventory, getOrders } from "@/lib/orders";
import { getSubscribers } from "@/lib/subscribers";
import { getUsersWithStats } from "@/lib/users";
import { markOrderPaid } from "@/lib/actions";
import { PRODUCT } from "@/lib/config";
import { formatUsd, padNumber } from "@/lib/format";

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function SalesChart({ sales }: { sales: { date: string; count: number; revenue: number }[] }) {
  const max = Math.max(1, ...sales.map((s) => s.count));

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${sales.length * 30} 130`} className="w-full min-w-[420px]">
        {sales.map((sale, i) => {
          const h = (sale.count / max) * 84;
          const x = i * 30 + 3;
          const active = sale.count > 0;
          return (
            <g key={sale.date}>
              <rect
                x={x}
                y={100 - h}
                width={20}
                height={h}
                rx={2}
                fill={active ? "#c9a15b" : "#221c12"}
              >
                <title>
                  {sale.date} — {sale.count} unit{sale.count === 1 ? "" : "s"} ·{" "}
                  {formatUsd(sale.revenue)}
                </title>
              </rect>
              {(i % 2 === 0 || i === sales.length - 1) && (
                <text
                  x={x + 10}
                  y={116}
                  textAnchor="middle"
                  fontSize="8"
                  fill="#777168"
                >
                  {sale.date.slice(5)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export async function AdminDashboard() {
  const [inventory, orders, subscribers, users, sales] = await Promise.all([
    getInventory(),
    getOrders(),
    getSubscribers(),
    getUsersWithStats(),
    getDailySales(14),
  ]);

  const revenue = orders.reduce((sum, order) => sum + order.amountUsd, 0);

  const cards = [
    { label: "Remaining", value: `${inventory.remaining} / ${PRODUCT.totalUnits}` },
    { label: "Units sold", value: String(inventory.sold) },
    { label: "Orders", value: String(orders.length) },
    { label: "Customers", value: String(users.length) },
    { label: "Subscribers", value: String(subscribers.length) },
    { label: "Revenue", value: formatUsd(revenue) },
  ];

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
        <form action="/api/auth/logout" method="POST">
          <button
            type="submit"
            className="btn btn-ghost h-9 w-[120px] justify-center px-4 text-[10px]"
          >
            Log out
          </button>
        </form>
      </header>

      {/* Summary */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <div key={card.label} className="border border-goldline bg-surface p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-gold-soft">
              {card.label}
            </p>
            <p className="mt-2 font-serif text-2xl font-medium text-cream">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sales chart */}
      <section className="mt-10">
        <h2 className="font-serif text-xl font-medium text-cream">
          Sales — last 14 days
        </h2>
        <div className="mt-4 border border-goldline bg-surface p-4">
          <SalesChart sales={sales} />
        </div>
      </section>

      {/* Orders */}
      <section className="mt-10">
        <h2 className="font-serif text-xl font-medium text-cream">Orders</h2>
        {orders.length === 0 ? (
          <p className="mt-4 text-sm text-gray">No orders yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto border border-goldline">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-surface text-[11px] uppercase tracking-[0.14em] text-gold-soft">
                <tr>
                  <th className="px-4 py-3">Number</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3" />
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
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-wide ${
                          order.status === "paid"
                            ? "border-gold text-gold-light"
                            : "border-goldhair text-gold-soft"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">{formatDate(order.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      {order.status !== "paid" && (
                        <form action={markOrderPaid}>
                          <input type="hidden" name="id" value={order.id} />
                          <button
                            type="submit"
                            className="text-[11px] uppercase tracking-wide text-gold-soft transition-colors hover:text-gold-light"
                          >
                            Mark paid
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Customers */}
      <section className="mt-10">
        <h2 className="font-serif text-xl font-medium text-cream">Customers</h2>
        {users.length === 0 ? (
          <p className="mt-4 text-sm text-gray">No customers yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto border border-goldline">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-surface text-[11px] uppercase tracking-[0.14em] text-gold-soft">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Units</th>
                  <th className="px-4 py-3">Spent</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-goldhair">
                {users.map((user) => (
                  <tr key={user.id} className="text-gray">
                    <td className="px-4 py-3 text-cream">{user.name}</td>
                    <td className="px-4 py-3">{user.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-wide ${
                          user.role === "admin"
                            ? "border-gold text-gold-light"
                            : "border-goldhair text-gold-soft"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">{user.orderCount}</td>
                    <td className="px-4 py-3">{user.units}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatUsd(user.totalSpent)}
                    </td>
                    <td className="px-4 py-3">{formatDate(user.createdAt)}</td>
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
