import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { PRODUCT } from "@/lib/config";
import { formatBss, formatUsd, padNumber } from "@/lib/format";
import { getOrderById } from "@/lib/orders";
import { withSession } from "@/lib/users";
import { CapVisual } from "@/components/cap-visual";
import { GLASS, Stepper, StatusChip } from "@/components/account-view";

export const metadata: Metadata = {
  title: "Tu pedido — CYDEON",
};

const SUPPORT_URL = "https://wa.me/584121608604";

// Orders in these states hold no pieces: their numbers may belong to someone else.
const CLOSED: Record<string, { title: string; text: string }> = {
  cancelled: {
    title: "Pedido cancelado",
    text: "Este pedido fue cancelado y sus piezas quedaron libres. Si ya pagaste, escríbenos a soporte.",
  },
  expired: {
    title: "Reserva vencida",
    text: "El tiempo para pagar terminó y las piezas quedaron libres. Puedes hacer un nuevo pedido.",
  },
  refund_required: {
    title: "Reembolso pendiente",
    text: "Recibimos tu pago cuando ya no quedaban piezas disponibles. Escríbenos a soporte para tu reembolso.",
  },
};

const METHODS: Record<string, string> = {
  card: "Tarjeta (Stripe)",
  pagomovil: "Pago móvil",
  transferencia: "Transferencia",
  binance: "Binance Pay",
  zelle: "Zelle",
};

function OrderFallback() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <div className={`${GLASS} p-16 text-center`}>
        <p className="font-serif text-lg tracking-[0.2em] text-gray">Cargando tu pedido…</p>
      </div>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-80 w-[32rem] -translate-x-1/2 rounded-full bg-gold/15 blur-3xl" />
      <div className="mx-auto max-w-2xl px-6 py-14">{children}</div>
    </div>
  );
}

async function OrderContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withSession(async (user) => {
    if (!user) redirect(`/login?next=/order/${id}`);

    const order = await getOrderById(id);

    // Only the owner (or an admin) may view an order: never leak other
    // customers' names, emails or shipping details.
    if (!order || (order.userId !== user.id && user.role !== "admin")) notFound();

    const closed = CLOSED[order.status];
    if (closed) {
      return (
        <Shell>
          <div className={`${GLASS} p-8 text-center sm:p-12`}>
            <h1 className="font-serif text-3xl text-cream">{closed.title}</h1>
            <p className="mt-5 text-sm leading-relaxed text-gray">{closed.text}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" className="btn btn-solid h-11 px-6 text-[11px]">
                <MessageCircle size={14} /> Soporte
              </a>
              <Link href="/account" className="btn btn-ghost h-11 px-6 text-[11px]">Mi cuenta</Link>
            </div>
          </div>
        </Shell>
      );
    }

    const label = order.units.map((unit) => padNumber(unit.number)).join(", ");
    const confirmed = order.status === "paid";
    const method = METHODS[order.paymentMethod] ?? order.paymentMethod;

    return (
      <Shell>
        <div className={`${GLASS} p-8 text-center sm:p-12`}>
          <CapVisual className="mx-auto h-32 w-32" />
          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.35em] text-gold-soft">
            {confirmed ? "Pedido confirmado" : "Pedido registrado"}
          </p>
          <h1 className="mt-3 font-serif text-3xl text-cream sm:text-4xl">Propietario #{label}</h1>
          <p className="mt-2 text-[11px] uppercase tracking-[0.3em] text-gray-soft">de {PRODUCT.totalUnits}</p>
          <div className="mt-5 flex justify-center"><StatusChip status={order.status} /></div>

          <div className="mx-auto mt-8 max-w-md"><Stepper status={order.status} /></div>

          <p className="mt-8 text-sm leading-relaxed text-gray">
            {confirmed ? "Felicitaciones" : "Gracias"}, {order.name.split(" ")[0]}. Tu pieza, la {PRODUCT.name} {PRODUCT.edition}, está{" "}
            {confirmed ? "confirmada" : "reservada"}.
          </p>

          <dl className="mt-8 space-y-3 rounded-xl border border-white/10 bg-black/30 p-6 text-left text-sm">
            <div className="flex justify-between"><dt className="text-gray">Número de pieza</dt><dd className="font-medium text-gold-light">#{label} / {PRODUCT.totalUnits}</dd></div>
            <div className="flex justify-between"><dt className="text-gray">Cantidad</dt><dd className="text-cream">{order.quantity}</dd></div>
            <div className="flex justify-between"><dt className="text-gray">Método de pago</dt><dd className="text-cream">{method}</dd></div>
            <div className="flex justify-between border-t border-white/10 pt-3">
              <dt className="text-gray">Total</dt>
              <dd className="text-right font-medium tabular-nums text-gold-light">
                {formatUsd(order.amountUsd)}
                {order.amountVes ? <span className="block text-xs text-gray-soft">≈ {formatBss(order.amountVes)}</span> : null}
              </dd>
            </div>
          </dl>

          <p className="mt-6 text-xs leading-relaxed text-gray-soft">
            {confirmed
              ? "Pago confirmado. Usaremos estos datos para preparar tu envío."
              : order.status === "pending_verification"
                ? "El pago está pendiente de verificación. Tu pieza queda reservada mientras validamos el comprobante."
                : "El pago está pendiente de confirmación. Tu pieza permanece reservada temporalmente."}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/account" className="btn btn-solid h-11 px-6 text-[11px]">Mi cuenta</Link>
            <Link href="/" className="btn btn-ghost h-11 px-6 text-[11px]">Volver a CYDEON</Link>
          </div>
        </div>
      </Shell>
    );
  });
}

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<OrderFallback />}>
      <OrderContent params={params} />
    </Suspense>
  );
}
