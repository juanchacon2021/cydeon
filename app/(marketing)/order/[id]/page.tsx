import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { PRODUCT } from "@/lib/config";
import { formatBss, formatUsd, padNumber } from "@/lib/format";
import { getOrderById } from "@/lib/orders";
import { withSession } from "@/lib/users";
import { CapVisual } from "@/components/cap-visual";

export const metadata: Metadata = {
  title: "Tu pedido — CYDEON",
};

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

function OrderFallback() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <div className="rounded-2xl border border-goldline bg-surface p-16 text-center">
        <p className="font-serif text-lg tracking-[0.2em] text-gray">
          Reservando tu pieza…
        </p>
      </div>
    </div>
  );
}

async function OrderContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withSession(async (user) => {
    if (!user) redirect(`/login?next=/order/${id}`);

    const order = await getOrderById(id);

    // Only the owner (or an admin) may view an order — never leak other
    // customers' names, emails or shipping details.
    if (!order || (order.userId !== user.id && user.role !== "admin")) notFound();

    const closed = CLOSED[order.status];
    if (closed) {
      return (
        <div className="mx-auto max-w-2xl px-6 py-16">
          <div className="rounded-2xl border border-goldline bg-surface p-8 text-center sm:p-12">
            <h1 className="font-serif text-3xl font-medium tracking-wide text-cream">
              {closed.title}
            </h1>
            <p className="mt-6 text-sm leading-relaxed text-gray">{closed.text}</p>
            <a
              href="https://wa.me/584121608604"
              className="mt-6 block text-sm text-gold-light underline"
            >
              Contactar soporte por WhatsApp
            </a>
            <Link
              href="/"
              className="btn btn-ghost mt-8 h-11 w-[200px] justify-center px-6 text-[11px]"
            >
              Volver a CYDEON
            </Link>
          </div>
        </div>
      );
    }

    // Pieces of one order are not necessarily consecutive.
    const label = order.units.map((unit) => padNumber(unit.number)).join(", ");
    const confirmed = order.status === "paid";

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <div className="rounded-2xl border border-goldline bg-surface p-8 text-center sm:p-12">
        <CapVisual className="mx-auto h-36 w-36" />

        <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.35em] text-gold-soft">
          {confirmed ? "Pedido confirmado" : "Pedido registrado"}
        </p>
        <h1 className="mt-4 font-serif text-3xl font-medium tracking-wide text-cream sm:text-4xl">
          Propietario #{label}
        </h1>
        <p className="mt-3 text-[11px] uppercase tracking-[0.3em] text-gray-soft">
          de {PRODUCT.totalUnits}
        </p>

        <div className="mx-auto mt-8 h-px w-24 bg-goldline" />

        <p className="mt-8 text-sm leading-relaxed text-gray">
          {confirmed ? "Felicitaciones" : "Gracias"}, {order.name.split(" ")[0]}. Tu pieza — la{" "}
          {PRODUCT.name} {PRODUCT.edition} — está {confirmed ? "confirmada" : "reservada"}. Hemos registrado tu pedido.
        </p>

        <div className="mt-8 rounded-xl border border-goldline bg-black/40 p-6 text-left">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray">Número de pieza</dt>
              <dd className="font-medium text-gold-light">
                #{label} / {PRODUCT.totalUnits}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray">Cantidad</dt>
              <dd className="text-cream">{order.quantity}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray">Método de pago</dt>
              <dd className="capitalize text-cream">
                {order.paymentMethod === "card"
                  ? "Tarjeta (Stripe)"
                  : order.paymentMethod === "pagomovil"
                    ? "Pago móvil"
                    : order.paymentMethod === "transferencia"
                      ? "Transferencia"
                      : order.paymentMethod === "binance"
                        ? "Binance Pay"
                        : "Zelle"}
              </dd>
            </div>
            <div className="flex justify-between border-t border-goldhair pt-3">
              <dt className="text-gray">Total</dt>
              <dd className="text-right font-medium tabular-nums text-gold-light">
                {formatUsd(order.amountUsd)}
                {order.amountVes ? <span className="block text-xs text-gray-soft">≈ {formatBss(order.amountVes)}</span> : null}
              </dd>
            </div>
          </dl>
        </div>

        <p className="mt-6 text-xs leading-relaxed text-gray-soft">
          {order.status === "paid"
            ? "Pago confirmado. Usaremos estos datos para preparar tu envío."
            : order.status === "pending_verification"
              ? "El pago está pendiente de verificación. Tu pieza quedará reservada mientras validamos el comprobante."
              : "El pago está pendiente de confirmación. Tu pieza permanece reservada temporalmente."}
        </p>

        <Link
          href="/"
          className="btn btn-ghost mt-8 h-11 w-[200px] justify-center px-6 text-[11px]"
        >
          Volver a CYDEON
        </Link>
      </div>
    </div>
  );
  });
}

export default function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<OrderFallback />}>
      <OrderContent params={params} />
    </Suspense>
  );
}
