"use client";

import { useState } from "react";
import { Check, CheckCircle2, CreditCard, Eye, MessageCircle, X } from "lucide-react";
import { markOrderPaid, rejectOrder } from "@/lib/actions";
import { formatBss, formatUsd, padNumber } from "@/lib/format";

export type AdminOrder = {
  id: string;
  number: number;
  name: string;
  email: string;
  quantity: number;
  amountUsd: number;
  amountVes: number | null;
  paymentMethod: string;
  paymentReference: string | null;
  status: string;
  country: string;
  address: string;
  city: string;
  postalCode: string;
  shippingMethod: string | null;
  shippingAgency: string | null;
  shippingState: string | null;
  shippingMunicipality: string | null;
  shippingAddress: string | null;
  shippingReference: string | null;
  nationalId: string | null;
  phone: string | null;
  userId: string | null;
  createdAt: string;
  paidAt: string | null;
  units?: Array<{ number: number }>;
  stripePaymentIntentId?: string | null;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  provider: string;
  emailVerified: boolean;
  phone?: string | null;
  orderCount: number;
  units: number;
  totalSpent: number;
  createdAt: string;
  orders: Array<{ id: string; number: number; units?: Array<{ number: number }>; quantity: number; amountUsd: number; status: string; createdAt: string }>;
};

export type AdminSubscriber = {
  id: string;
  email: string;
  createdAt: string;
};

export type AdminSale = {
  date: string;
  count: number;
  revenue: number;
};

type Props = {
  inventory: { remaining: number; sold: number; total: number };
  orders: AdminOrder[];
  subscribers: AdminSubscriber[];
  users: AdminUser[];
  sales: AdminSale[];
};

const STATUS_LABELS: Record<string, string> = {
  paid: "Pagado",
  pending_verification: "Pendiente de verificación",
  pending: "Pago pendiente",
  reserved: "Reservado",
  cancelled: "Cancelado",
  expired: "Vencido",
  refund_required: "Reembolsar",
};

const OPEN = ["reserved", "pending", "pending_verification"];
// Orders in these states hold no pieces.
const CLOSED = ["cancelled", "expired", "refund_required"];

function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? status;
}

function pieceLabel(order: { number: number; status: string; units?: Array<{ number: number }> }) {
  if (CLOSED.includes(order.status)) return "—";
  const numbers = order.units?.length ? order.units.map((unit) => unit.number) : [order.number];
  return numbers.map((number) => `#${padNumber(number)}`).join(", ");
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("es-VE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function SalesChart({ sales }: { sales: AdminSale[] }) {
  const max = Math.max(1, ...sales.map((sale) => sale.count));
  const width = sales.length * 42;

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} 150`} className="w-full min-w-[560px]" role="img" aria-label="Sales over the last 14 days">
        <defs>
          <linearGradient id="salesGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f0d393" />
            <stop offset="55%" stopColor="#c9a15b" />
            <stop offset="100%" stopColor="#80602e" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = 112 - ratio * 92;
          return (
            <g key={ratio}>
              <line x1="0" x2={width} y1={y} y2={y} stroke="#c9a15b" strokeOpacity="0.12" />
              <text x="4" y={y - 4} fill="#777168" fontSize="8">
                {Math.round(max * ratio)}
              </text>
            </g>
          );
        })}

        {sales.map((sale, i) => {
          const height = sale.count > 0 ? Math.max(8, (sale.count / max) * 92) : 3;
          const x = i * 42 + 18;
          const intensity = sale.count / max;
          const color = intensity > 0.75 ? "#f0d393" : intensity > 0.4 ? "#c9a15b" : "#80602e";

          return (
            <g key={sale.date}>
              <rect
                x={x}
                y={112 - height}
                width="24"
                height={height}
                rx="7"
                fill={sale.count > 0 ? "url(#salesGold)" : color}
                stroke={sale.count > 0 ? "#e5c47d" : "transparent"}
                strokeOpacity="0.45"
                aria-label={`${sale.date}: ${sale.count} units, ${formatUsd(sale.revenue)}`}
              />
              {(i % 2 === 0 || i === sales.length - 1) && (
                <text x={x + 12} y="132" textAnchor="middle" fontSize="8" fill="#777168">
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

function getWhatsAppUrl(phone: string | null | undefined) {
  if (!phone) return null;

  let digits = phone.replace(/[^0-9]/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) digits = `58${digits.slice(1)}`;
  if (!digits.startsWith("58") && digits.length === 10) digits = `58${digits}`;

  return `https://wa.me/${digits}?text=${encodeURIComponent("Hola, te escribimos desde CYDEON.")}`;
}

export function AdminDashboardView({ inventory, orders, subscribers, users, sales }: Props) {
  const [tab, setTab] = useState<"orders" | "customers" | "subscribers">("orders");
  const [confirmOrder, setConfirmOrder] = useState<AdminOrder | null>(null);
  const [rejectingOrder, setRejectingOrder] = useState<AdminOrder | null>(null);
  const [detailOrder, setDetailOrder] = useState<AdminOrder | null>(null);
  const [detailUser, setDetailUser] = useState<AdminUser | null>(null);

  const revenue = orders
    .filter((order) => order.status === "paid")
    .reduce((sum, order) => sum + order.amountUsd, 0);
  const refunds = orders.filter((order) => order.status === "refund_required").length;
  const pendingPayments = orders.filter((order) => order.status === "pending_verification").length;
  const cards = [
    { label: "Disponibles", value: `${inventory.remaining} / ${inventory.total}` },
    { label: "Unidades vendidas", value: String(inventory.sold) },
    { label: "Pedidos", value: String(orders.length) },
    { label: "Pagos por verificar", value: String(pendingPayments) },
    { label: "Clientes", value: String(users.length) },
    { label: "Suscriptores", value: String(subscribers.length) },
    { label: "Ingresos", value: formatUsd(revenue) },
  ];

  return (
    <>
      <div className="mx-auto max-w-6xl px-6 py-10 sm:px-10 lg:px-16">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-goldhair pb-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-gold-soft">CYDEON — Admin</p>
            <h1 className="mt-2 font-serif text-3xl font-medium text-cream">Panel</h1>
          </div>
          <form action="/api/auth/logout" method="POST">
            <button type="submit" className="btn btn-ghost h-9 w-[120px] justify-center px-4 text-[10px]">Cerrar sesión</button>
          </form>
        </header>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {cards.map((card) => (
            <div key={card.label} className="border border-goldline bg-surface p-4">
              <p className="text-[10px] uppercase tracking-[0.16em] text-gold-soft">{card.label}</p>
              <p className="mt-2 font-serif text-2xl font-medium text-cream">{card.value}</p>
            </div>
          ))}
        </div>

        {refunds > 0 && (
          <p className="mt-4 border border-gold bg-gold/10 p-4 text-sm text-gold-light" role="alert">
            Pedidos por reembolsar en Stripe: {refunds}
          </p>
        )}

        <section className="mt-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-gold-soft">Rendimiento</p>
              <h2 className="mt-1 font-serif text-xl font-medium text-cream">Ventas — últimos 14 días</h2>
            </div>
            <span className="border border-goldhair px-3 py-1 text-[10px] uppercase tracking-wide text-gold-soft">Unidades vendidas</span>
          </div>
          <div className="mt-4 border border-goldline bg-surface p-4">
            <SalesChart sales={sales} />
          </div>
        </section>

        <nav className="mt-10 flex gap-2 overflow-x-auto border-b border-goldhair" aria-label="Admin sections">
          {([
            ["orders", `Pedidos (${orders.length})`],
            ["customers", `Clientes (${users.length})`],
            ["subscribers", `Suscriptores (${subscribers.length})`],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={`border-b px-5 py-3 text-[11px] uppercase tracking-[0.14em] transition-colors ${tab === value ? "border-gold text-gold-light" : "border-transparent text-gray hover:text-gold-soft"}`}
            >
              {label}
            </button>
          ))}
        </nav>

        {tab === "orders" && (
          <section className="mt-6">
            {orders.length === 0 ? (
              <p className="text-sm text-gray">Aún no hay pedidos.</p>
            ) : (
              <div className="overflow-x-auto border border-goldline">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-surface text-[11px] uppercase tracking-[0.14em] text-gold-soft">
                    <tr><th className="px-4 py-3">Número</th><th className="px-4 py-3">Nombre</th><th className="px-4 py-3">Correo</th><th className="px-4 py-3">Cant.</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3">Fecha</th><th className="px-4 py-3" /></tr>
                  </thead>
                  <tbody className="divide-y divide-goldhair">
                    {orders.map((order) => (
                      <tr key={order.id} className="text-gray">
                        <td className="px-4 py-3 font-serif text-gold-light">{pieceLabel(order)}</td>
                        <td className="px-4 py-3 text-cream">{order.name}</td>
                        <td className="px-4 py-3">{order.email}</td>
                        <td className="px-4 py-3">{order.quantity}</td>
                        <td className="px-4 py-3 tabular-nums">{formatUsd(order.amountUsd)}</td>
                        <td className="px-4 py-3"><span className={`rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-wide ${order.status === "paid" ? "border-gold text-gold-light" : "border-goldhair text-gold-soft"}`}>{statusLabel(order.status)}</span></td>
                        <td className="px-4 py-3">{formatDate(order.createdAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setDetailOrder(order)} className="inline-flex h-9 items-center gap-2 rounded-full border border-goldline px-3 text-[10px] uppercase tracking-wide text-gold-soft transition hover:border-gold hover:text-gold-light">
                              <Eye size={14} /> Ver detalle
                            </button>
                            {OPEN.includes(order.status) && (
                              <button type="button" onClick={() => setConfirmOrder(order)} className="inline-flex h-9 items-center gap-2 rounded-full border border-goldline bg-gold/10 px-4 text-[10px] uppercase tracking-wide text-gold-light transition hover:border-gold hover:bg-gold/20">
                                <CreditCard size={14} /> Marcar pagado
                              </button>
                            )}
                            {/* Manual payments only: a card order can still be paid through its Stripe session. */}
                            {order.status === "pending_verification" && (
                              <button type="button" onClick={() => setRejectingOrder(order)} className="inline-flex h-9 items-center gap-2 rounded-full border border-goldline px-3 text-[10px] uppercase tracking-wide text-gray transition hover:border-gold hover:text-cream">
                                <X size={14} /> Rechazar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {tab === "customers" && (
          <section className="mt-6">
            {users.length === 0 ? <p className="text-sm text-gray">Aún no hay clientes.</p> : (
              <div className="overflow-x-auto border border-goldline">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-surface text-[11px] uppercase tracking-[0.14em] text-gold-soft"><tr><th className="px-4 py-3">Nombre</th><th className="px-4 py-3">Correo</th><th className="px-4 py-3">Rol</th><th className="px-4 py-3">Pedidos</th><th className="px-4 py-3">Unidades</th><th className="px-4 py-3">Gastado</th><th className="px-4 py-3">Se unió</th><th className="px-4 py-3" /></tr></thead>
                  <tbody className="divide-y divide-goldhair">
                    {users.map((user) => (
                      <tr key={user.id} className="text-gray"><td className="px-4 py-3 text-cream">{user.name}</td><td className="px-4 py-3">{user.email}</td><td className="px-4 py-3"><span className={`rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-wide ${user.role === "admin" ? "border-gold text-gold-light" : "border-goldhair text-gold-soft"}`}>{user.role}</span></td><td className="px-4 py-3">{user.orderCount}</td><td className="px-4 py-3">{user.units}</td><td className="px-4 py-3 tabular-nums">{formatUsd(user.totalSpent)}</td><td className="px-4 py-3">{formatDate(user.createdAt)}</td><td className="px-4 py-3 text-right"><button type="button" onClick={() => setDetailUser(user)} className="inline-flex h-9 items-center gap-2 rounded-full border border-goldline px-3 text-[10px] uppercase tracking-wide text-gold-soft transition hover:border-gold hover:text-gold-light"><Eye size={14} /> Ver detalle</button></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {tab === "subscribers" && (
          <section className="mt-6">
            {subscribers.length === 0 ? <p className="text-sm text-gray">Aún no hay suscriptores.</p> : (
              <div className="overflow-x-auto border border-goldline">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="bg-surface text-[11px] uppercase tracking-[0.14em] text-gold-soft"><tr><th className="px-4 py-3">Correo</th><th className="px-4 py-3">Se unió</th></tr></thead>
                  <tbody className="divide-y divide-goldhair">{subscribers.map((subscriber) => <tr key={subscriber.id} className="text-gray"><td className="px-4 py-3 text-cream">{subscriber.email}</td><td className="px-4 py-3">{formatDate(subscriber.createdAt)}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>

      {confirmOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="payment-confirm-title">
          <div className="relative w-full max-w-md border border-goldline bg-surface p-6 shadow-2xl">
            <button type="button" aria-label="Cerrar confirmación" onClick={() => setConfirmOrder(null)} className="absolute right-4 top-4 text-gray hover:text-gold-light"><X size={18} /></button>
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold bg-gold/10 text-gold-light"><CheckCircle2 size={24} /></div>
            <h2 id="payment-confirm-title" className="mt-5 font-serif text-2xl text-cream">Confirmar pago</h2>
            <p className="mt-3 text-sm leading-6 text-gray">¿Marcar el pedido <span className="text-gold-light">{pieceLabel(confirmOrder)}</span> de <span className="text-cream">{confirmOrder.name}</span> como pagado por <span className="text-gold-light">{formatUsd(confirmOrder.amountUsd)}</span>?</p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmOrder(null)} className="btn btn-ghost h-10 px-5 text-[10px]">Cancelar</button>
              <form action={markOrderPaid} onSubmit={() => setConfirmOrder(null)}>
                <input type="hidden" name="id" value={confirmOrder.id} />
                <button type="submit" className="btn btn-solid h-10 justify-center gap-2 px-5 text-[10px]"><Check size={14} /> Confirmar pago</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {rejectingOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="reject-title">
          <div className="w-full max-w-md border border-goldline bg-surface p-6 shadow-2xl">
            <h2 id="reject-title" className="font-serif text-2xl text-cream">Rechazar pago</h2>
            <p className="mt-3 text-sm leading-6 text-gray">¿Cancelar el pedido <span className="text-gold-light">{pieceLabel(rejectingOrder)}</span> de <span className="text-cream">{rejectingOrder.name}</span>? Sus piezas quedarán disponibles y no se puede deshacer.</p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setRejectingOrder(null)} className="btn btn-ghost h-10 px-5 text-[10px]">Volver</button>
              <form action={rejectOrder} onSubmit={() => setRejectingOrder(null)}>
                <input type="hidden" name="id" value={rejectingOrder.id} />
                <button type="submit" className="btn btn-solid h-10 justify-center px-5 text-[10px]">Rechazar pedido</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {detailOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/85 px-4 py-8 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="order-detail-title">
          <div className="relative my-auto w-full max-w-2xl border border-goldline bg-surface p-6 shadow-2xl">
            <button type="button" aria-label="Cerrar detalle del pedido" onClick={() => setDetailOrder(null)} className="absolute right-4 top-4 text-gray hover:text-gold-light"><X size={18} /></button>
            <p className="text-[10px] uppercase tracking-[0.2em] text-gold-soft">Pedido {pieceLabel(detailOrder)}</p>
            <h2 id="order-detail-title" className="mt-2 font-serif text-2xl text-cream">Detalle administrativo</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="border border-goldhair p-4 text-sm"><p className="text-[10px] uppercase tracking-[0.14em] text-gold-soft">Cliente</p><p className="mt-2 text-cream">{detailOrder.name}</p><p className="mt-1 text-gray">{detailOrder.email}</p></div>
              <div className="border border-goldhair p-4 text-sm"><p className="text-[10px] uppercase tracking-[0.14em] text-gold-soft">Estado y pago</p><p className="mt-2 text-cream">{statusLabel(detailOrder.status)}</p>{detailOrder.stripePaymentIntentId && <p className="mt-1 break-all text-xs text-gray-soft">Stripe: {detailOrder.stripePaymentIntentId}</p>}<p className="mt-1 text-gray">{detailOrder.paymentMethod}</p>{detailOrder.paymentReference && <p className="mt-1 break-all text-xs text-gray-soft">Ref.: {detailOrder.paymentReference}</p>}</div>
              <div className="border border-goldhair p-4 text-sm"><p className="text-[10px] uppercase tracking-[0.14em] text-gold-soft">Dirección de envío</p><p className="mt-2 text-cream">{detailOrder.shippingAddress || detailOrder.address}</p><p className="mt-1 text-gray">{detailOrder.shippingMunicipality || detailOrder.city}{detailOrder.shippingState ? `, ${detailOrder.shippingState}` : ""}</p><p className="mt-1 text-gray">{detailOrder.country} · {detailOrder.postalCode}</p>{detailOrder.shippingAgency && <p className="mt-2 text-gold-soft">Agencia: {detailOrder.shippingAgency}</p>}</div>
              <div className="border border-goldhair p-4 text-sm"><p className="text-[10px] uppercase tracking-[0.14em] text-gold-soft">Contacto y pedido</p><p className="mt-2 text-cream">{detailOrder.phone || "Sin teléfono registrado"}</p><p className="mt-1 text-gray">Cédula: {detailOrder.nationalId || "No registrada"}</p><p className="mt-1 text-gray">Cantidad: {detailOrder.quantity}</p><p className="mt-1 text-gold-light">{formatUsd(detailOrder.amountUsd)}{detailOrder.amountVes ? ` · ${formatBss(detailOrder.amountVes)}` : ""}</p></div>
            </div>
            {detailOrder.shippingReference && <p className="mt-4 border border-goldhair p-3 text-xs text-gray-soft"><strong className="text-gold-soft">Referencia de ubicación:</strong> {detailOrder.shippingReference}</p>}
            <button type="button" onClick={() => setDetailOrder(null)} className="btn btn-ghost mt-6 h-10 w-full justify-center text-[10px]">Cerrar detalle</button>
          </div>
        </div>
      )}

      {detailUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/85 px-4 py-8 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="user-detail-title">
          <div className="relative my-auto w-full max-w-2xl border border-goldline bg-surface p-6 shadow-2xl">
            <button type="button" aria-label="Cerrar detalle del cliente" onClick={() => setDetailUser(null)} className="absolute right-4 top-4 text-gray hover:text-gold-light"><X size={18} /></button>
            <p className="text-[10px] uppercase tracking-[0.2em] text-gold-soft">Cliente registrado</p>
            <h2 id="user-detail-title" className="mt-2 font-serif text-2xl text-cream">{detailUser.name}</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="border border-goldhair p-4 text-sm"><p className="text-[10px] uppercase tracking-[0.14em] text-gold-soft">Contacto</p><p className="mt-2 text-cream">{detailUser.email}</p><p className="mt-1 text-gray">Teléfono: {detailUser.phone || "No registrado"}</p>{detailUser.phone && getWhatsAppUrl(detailUser.phone) ? (<a href={getWhatsAppUrl(detailUser.phone)!} target="_blank" rel="noopener noreferrer" className="btn btn-ghost mt-4 h-9 gap-2 justify-center px-4 text-[10px]"><MessageCircle size={15} strokeWidth={1.6} /> Escribir por WhatsApp</a>) : null}<p className="mt-2 text-gray">ID: {detailUser.id}</p></div>
              <div className="border border-goldhair p-4 text-sm"><p className="text-[10px] uppercase tracking-[0.14em] text-gold-soft">Cuenta</p><p className="mt-2 text-cream">Rol: {detailUser.role}</p><p className="mt-1 text-gray">Acceso: {detailUser.provider}</p><p className="mt-1 text-gray">Correo: {detailUser.emailVerified ? "Verificado" : "Sin verificar"}</p></div>
            </div>
            <div className="mt-4 border border-goldhair p-4 text-sm"><p className="text-[10px] uppercase tracking-[0.14em] text-gold-soft">Resumen</p><p className="mt-2 text-gray">{detailUser.orderCount} pedidos · {detailUser.units} unidades · {formatUsd(detailUser.totalSpent)} gastados</p><p className="mt-1 text-gray">Registrado el {formatDate(detailUser.createdAt)}</p></div>
            <div className="mt-4"><p className="text-[10px] uppercase tracking-[0.14em] text-gold-soft">Historial de pedidos</p>{detailUser.orders.length === 0 ? <p className="mt-3 text-sm text-gray">Sin pedidos registrados.</p> : <ul className="mt-3 divide-y divide-goldhair border border-goldhair">{detailUser.orders.map((order) => <li key={order.id} className="flex items-center justify-between px-4 py-3 text-sm"><span className="text-gold-light">{pieceLabel(order)}</span><span className="text-gray">×{order.quantity} · {formatUsd(order.amountUsd)}</span><span className="text-xs text-gold-soft">{statusLabel(order.status)}</span></li>)}</ul>}</div>
            <button type="button" onClick={() => setDetailUser(null)} className="btn btn-ghost mt-6 h-10 w-full justify-center text-[10px]">Cerrar detalle</button>
          </div>
        </div>
      )}
    </>
  );
}
