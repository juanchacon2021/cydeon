import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { withSession } from "@/lib/users";
import { getOrdersByUser } from "@/lib/orders";
import { updateProfile } from "@/lib/actions";
import { PRODUCT } from "@/lib/config";
import { formatUsd, padNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Mi cuenta — CYDEON",
};

const STATUS_LABELS: Record<string, string> = {
  paid: "Pagado",
  pending_verification: "Pendiente de verificación",
  pending: "Pago pendiente",
  reserved: "Reservado",
  cancelled: "Cancelado",
  expired: "Vencido",
  refund_required: "Reembolso pendiente",
};

// Orders in these states hold no pieces.
const CLOSED = ["cancelled", "expired", "refund_required"];

function AccountFallback() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6">
      <p className="font-serif text-lg tracking-[0.2em] text-gray">
        Cargando…
      </p>
    </div>
  );
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("es-VE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

async function AccountContent() {
  return withSession(async (user) => {
    if (!user) redirect("/login?next=/account");

    const orders = await getOrdersByUser(user.id);
  const totalUnits = orders
    .filter((order) => !CLOSED.includes(order.status))
    .reduce((sum, order) => sum + order.quantity, 0);
  const totalSpent = orders
    .filter((order) => order.status === "paid")
    .reduce((sum, order) => sum + order.amountUsd, 0);

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 sm:px-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-goldhair pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold-soft">
            Mi cuenta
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
            Cerrar sesión
          </button>
        </form>
      </header>

      {/* Edit name */}
      <details className="mt-6">
        <summary className="cursor-pointer text-xs uppercase tracking-[0.16em] text-gold-soft transition-colors hover:text-gold-light">
          Editar nombre
        </summary>
        <form action={updateProfile} className="mt-4 flex max-w-sm gap-3">
          <input
            name="name"
            defaultValue={user.name}
            required
            minLength={2}
            className="h-10 w-full border border-goldline bg-black px-3 text-sm text-cream focus:border-gold focus:outline-none"
          />
          <button
            type="submit"
            className="btn btn-solid h-10 w-[88px] justify-center px-0 text-[11px]"
          >
            Guardar
          </button>
        </form>
      </details>

      {/* Summary */}
      {orders.length > 0 && (
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="border border-goldline bg-surface p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-gold-soft">
              Piezas
            </p>
            <p className="mt-2 font-serif text-2xl font-medium text-cream">
              {totalUnits}
            </p>
          </div>
          <div className="border border-goldline bg-surface p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-gold-soft">
              Pedidos
            </p>
            <p className="mt-2 font-serif text-2xl font-medium text-cream">
              {orders.length}
            </p>
          </div>
          <div className="border border-goldline bg-surface p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-gold-soft">
              Total pagado
            </p>
            <p className="mt-2 font-serif text-2xl font-medium text-cream">
              {formatUsd(totalSpent)}
            </p>
          </div>
        </div>
      )}

      <section className="mt-10">
        <h2 className="font-serif text-xl font-medium text-cream">Tus piezas</h2>

        {orders.length === 0 ? (
          <p className="mt-4 text-sm text-gray">
            Aún no tienes piezas.{" "}
            <Link href="/#collection" className="text-gold-light hover:underline">
              Reclama la tuya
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
                    {CLOSED.includes(order.status)
                      ? "Pedido sin piezas asignadas"
                      : `Propietario #${order.units.map((unit) => padNumber(unit.number)).join(", ")}`}
                  </p>
                  <p className="text-xs text-gray-soft">
                    {formatDate(order.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-cream">
                    {PRODUCT.name} · ×{order.quantity}
                  </p>
                  <div className="mt-1 flex items-center justify-end gap-2 text-sm text-gray-soft">
                    <span className="tabular-nums">{formatUsd(order.amountUsd)}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide ${
                        order.status === "paid"
                          ? "border-gold text-gold-light"
                          : "border-goldhair text-gold-soft"
                      }`}
                    >
                      {STATUS_LABELS[order.status] ?? order.status}
                    </span>
                  </div>
                  {(order.status === "reserved" || order.status === "pending") && (
                    <Link
                      href={`/api/orders/${order.id}/pay`}
                      className="mt-3 inline-flex h-9 items-center justify-center border border-gold px-4 text-[10px] uppercase tracking-[0.14em] text-gold-light transition-colors hover:bg-gold/10"
                    >
                      Pagar ahora
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-10 text-center text-xs text-gray-soft">
        <Link href="/" className="transition-colors hover:text-gold-light">
          ← Volver a CYDEON
        </Link>
      </p>
    </div>
  );
  });
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountFallback />}>
      <AccountContent />
    </Suspense>
  );
}
