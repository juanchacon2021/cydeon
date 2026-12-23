import Link from "next/link";
import { ArrowRight, LogOut, MessageCircle, Package, Pencil, Receipt, Wallet } from "lucide-react";
import { updateProfile } from "@/lib/actions";
import { PRODUCT } from "@/lib/config";
import { formatUsd, padNumber } from "@/lib/format";

export type AccountOrder = {
  id: string;
  quantity: number;
  amountUsd: number;
  status: string;
  createdAt: Date;
  units: { number: number }[];
};

export const GLASS =
  "rounded-2xl border border-gold/20 bg-white/[0.04] shadow-[0_10px_50px_-15px_rgba(0,0,0,0.9)] backdrop-blur-xl";
const SUPPORT_URL = "https://wa.me/584121608604";

export const STATUS_LABELS: Record<string, string> = {
  paid: "Pagado",
  pending_verification: "Verificando pago",
  pending: "Pago pendiente",
  reserved: "Reservado",
  cancelled: "Cancelado",
  expired: "Vencido",
  refund_required: "Reembolso pendiente",
};
export const CLOSED = ["cancelled", "expired", "refund_required"];
const STEPS = ["Reservada", "Pago", "Confirmada"];

/** How far along an order is: 0 reserved, 1 payment under review, 2 confirmed. */
export function stepOf(status: string): number {
  if (status === "paid") return 2;
  if (status === "pending_verification") return 1;
  return 0;
}

export function Stepper({ status }: { status: string }) {
  const current = stepOf(status);
  return (
    <ol className="flex items-center gap-2" aria-label="Progreso del pedido">
      {STEPS.map((label, index) => (
        <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
          <span
            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[10px] ${
              index <= current ? "border-gold bg-gold/20 text-gold-light" : "border-white/15 text-gray-soft"
            }`}
          >
            {index < current || status === "paid" ? "✓" : index + 1}
          </span>
          <span className={`hidden text-[10px] uppercase tracking-[0.14em] sm:block ${index <= current ? "text-gold-light" : "text-gray-soft"}`}>
            {label}
          </span>
          {index < STEPS.length - 1 && (
            <span className={`h-px flex-1 ${index < current ? "bg-gold/60" : "bg-white/10"}`} />
          )}
        </li>
      ))}
    </ol>
  );
}

export function StatusChip({ status }: { status: string }) {
  const tone =
    status === "paid"
      ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
      : CLOSED.includes(status)
        ? "border-white/15 bg-white/5 text-gray"
        : "border-gold/40 bg-gold/10 text-gold-light";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-wide ${tone}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

const formatDate = (date: Date) =>
  date.toLocaleDateString("es-VE", { year: "numeric", month: "short", day: "numeric" });

function OrderCard({ order }: { order: AccountOrder }) {
  const open = ["reserved", "pending"].includes(order.status);
  return (
    <li className={`${GLASS} p-5 transition motion-safe:hover:-translate-y-0.5 hover:border-gold/40 sm:p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-gold-soft">Propietario</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {order.units.map((unit) => (
              <span key={unit.number} className="rounded-lg border border-gold/30 bg-gold/10 px-3 py-1 font-serif text-2xl text-gold-light">
                #{padNumber(unit.number)}
              </span>
            ))}
          </div>
          <p className="mt-2 text-xs text-gray-soft">{formatDate(order.createdAt)} · {PRODUCT.name} ×{order.quantity}</p>
        </div>
        <div className="text-right">
          <StatusChip status={order.status} />
          <p className="mt-2 font-serif text-2xl tabular-nums text-cream">{formatUsd(order.amountUsd)}</p>
        </div>
      </div>
      <div className="mt-5"><Stepper status={order.status} /></div>
      <div className="mt-5 flex flex-wrap gap-3">
        {open && (
          <Link href={`/api/orders/${order.id}/pay`} className="btn btn-solid h-10 px-5 text-[10px]">
            Pagar ahora <ArrowRight size={14} />
          </Link>
        )}
        <Link href={`/order/${order.id}`} className="btn btn-ghost h-10 px-5 text-[10px]">Ver pedido</Link>
      </div>
    </li>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className={`${GLASS} p-5`}>
      <div className="flex items-center gap-2 text-gold-soft">{icon}<p className="text-[10px] uppercase tracking-[0.2em]">{label}</p></div>
      <p className="mt-3 font-serif text-4xl text-cream tabular-nums">{value}</p>
    </div>
  );
}

export function AccountView({ user, orders }: { user: { name: string; email: string }; orders: AccountOrder[] }) {
  const active = orders.filter((order) => !CLOSED.includes(order.status));
  const closed = orders.filter((order) => CLOSED.includes(order.status));
  const pieces = active.reduce((sum, order) => sum + order.quantity, 0);
  const spent = orders.filter((order) => order.status === "paid").reduce((sum, order) => sum + order.amountUsd, 0);

  return (
    <div className="relative isolate overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 -z-10 h-96 w-[36rem] -translate-x-1/2 rounded-full bg-gold/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute top-[40rem] -right-24 -z-10 h-80 w-80 rounded-full bg-gold-dark/20 blur-3xl" />

      <div className="mx-auto max-w-3xl px-6 py-14 sm:px-10">
        <header className={`${GLASS} p-6 sm:p-8`}>
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="grid h-16 w-16 place-items-center rounded-full border border-gold/50 bg-gold/10 font-serif text-3xl text-gold-light">
                {user.name.trim().charAt(0).toUpperCase() || "C"}
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.3em] text-gold-soft">Mi cuenta</p>
                <h1 className="mt-1 font-serif text-3xl text-cream sm:text-4xl">{user.name}</h1>
                <p className="mt-0.5 break-all text-sm text-gray">{user.email}</p>
              </div>
            </div>
            <form action="/api/auth/logout" method="POST">
              <button type="submit" className="btn btn-ghost h-10 px-4 text-[10px]">
                <LogOut size={14} /> Cerrar sesión
              </button>
            </form>
          </div>
          <details className="mt-5 border-t border-white/10 pt-4">
            <summary className="inline-flex cursor-pointer items-center gap-2 text-xs uppercase tracking-[0.16em] text-gold-soft transition-colors hover:text-gold-light">
              <Pencil size={13} /> Editar nombre
            </summary>
            <form action={updateProfile} className="mt-4 flex max-w-sm gap-3">
              <input
                name="name"
                defaultValue={user.name}
                required
                minLength={2}
                aria-label="Nombre"
                className="h-10 w-full rounded-lg border border-gold/25 bg-black/40 px-3 text-sm text-cream focus:border-gold focus:outline-none"
              />
              <button type="submit" className="btn btn-solid h-10 w-[96px] justify-center px-0 text-[11px]">Guardar</button>
            </form>
          </details>
        </header>

        {orders.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Stat icon={<Package size={15} />} label="Piezas" value={String(pieces)} />
            <Stat icon={<Receipt size={15} />} label="Pedidos" value={String(orders.length)} />
            <Stat icon={<Wallet size={15} />} label="Total pagado" value={formatUsd(spent)} />
          </div>
        )}

        <section className="mt-10">
          <h2 className="font-serif text-2xl text-cream">Tu colección</h2>
          {active.length === 0 ? (
            <div className={`${GLASS} mt-4 p-8 text-center`}>
              <p className="font-serif text-xl text-cream">Aún no tienes piezas</p>
              <p className="mt-2 text-sm text-gray">Solo existen {PRODUCT.totalUnits}. Cada una lleva su propio número.</p>
              <Link href="/checkout" className="btn btn-solid mt-5 h-11 px-6 text-[11px]">Reclamar la mía <ArrowRight size={14} /></Link>
            </div>
          ) : (
            <ul className="mt-4 space-y-4">{active.map((order) => <OrderCard key={order.id} order={order} />)}</ul>
          )}

          {closed.length > 0 && (
            <details className="mt-6">
              <summary className="cursor-pointer text-xs uppercase tracking-[0.16em] text-gold-soft hover:text-gold-light">
                Pedidos anteriores ({closed.length})
              </summary>
              <ul className="mt-3 space-y-2">
                {closed.map((order) => (
                  <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-gray">
                    <span>{formatDate(order.createdAt)} · ×{order.quantity} · {formatUsd(order.amountUsd)}</span>
                    <StatusChip status={order.status} />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>

        <aside className={`${GLASS} mt-10 flex flex-wrap items-center justify-between gap-4 p-5`}>
          <div>
            <p className="font-serif text-lg text-cream">¿Dudas con tu pedido?</p>
            <p className="text-sm text-gray">Escríbenos y te respondemos.</p>
          </div>
          <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost h-10 px-5 text-[10px]">
            <MessageCircle size={14} /> WhatsApp
          </a>
        </aside>

        <p className="mt-10 text-center text-xs text-gray-soft">
          <Link href="/" className="transition-colors hover:text-gold-light">← Volver a CYDEON</Link>
        </p>
      </div>
    </div>
  );
}
