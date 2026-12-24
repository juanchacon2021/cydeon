"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Mail,
  MessageCircle,
  Package,
  Search,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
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

// ---------------------------------------------------------------- constants

const STATUS_LABELS: Record<string, string> = {
  paid: "Pagado",
  pending_verification: "Pendiente de verificación",
  pending: "Pago pendiente",
  reserved: "Reservado",
  cancelled: "Cancelado",
  expired: "Vencido",
  refund_required: "Reembolsar",
};

const STATUS_PILL: Record<string, string> = {
  paid: "border-gold/50 bg-gold/15 text-gold-light",
  pending_verification: "border-[#c98b5b]/50 bg-[#c98b5b]/15 text-[#e6b08a]",
  pending: "border-white/15 bg-white/5 text-gray",
  reserved: "border-white/15 bg-white/5 text-gray",
  cancelled: "border-white/10 bg-white/[0.03] text-gray-soft",
  expired: "border-white/10 bg-white/[0.03] text-gray-soft",
  refund_required: "border-red-400/40 bg-red-400/10 text-red-300",
};

const METHOD_LABELS: Record<string, string> = {
  card: "Tarjeta",
  pagomovil: "Pago móvil",
  transferencia: "Transferencia",
  binance: "Binance Pay",
  zelle: "Zelle",
};

const C = {
  gold: "#e5c47d",
  copper: "#c98b5b",
  sage: "#8fb39a",
  slate: "#7f93b5",
  plum: "#a67c9c",
  warm: "#8c8577",
  muted: "#3b372f",
};
const METHOD_COLORS = [C.gold, C.copper, C.sage, C.slate, C.plum];

const OPEN = ["reserved", "pending", "pending_verification"];
// Orders in these states hold no pieces.
const CLOSED = ["cancelled", "expired", "refund_required"];
const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

// ------------------------------------------------------------------ helpers

function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? status;
}

function methodLabel(method: string) {
  return METHOD_LABELS[method] ?? method;
}

function pieceLabel(order: { number: number; status: string; units?: Array<{ number: number }> }) {
  if (CLOSED.includes(order.status)) return "—";
  const numbers = order.units?.length ? order.units.map((unit) => unit.number) : [order.number];
  return numbers.map((number) => `#${padNumber(number)}`).join(", ");
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("es-VE", { year: "numeric", month: "short", day: "numeric" });
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?";
}

function relativeTime(iso: string, now: number | null) {
  if (now === null) return formatDate(iso);
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "ahora";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  return days < 30 ? `hace ${days} d` : formatDate(iso);
}

function getWhatsAppUrl(phone: string | null | undefined, message = "Hola, te escribimos desde CYDEON.") {
  if (!phone) return null;

  let digits = phone.replace(/[^0-9]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (!digits) return null;
  if (digits.startsWith("0")) digits = `58${digits.slice(1)}`;
  if (!digits.startsWith("58") && digits.length === 10) digits = `58${digits}`;

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Smooth curve through the points that never overshoots (monotone cubic). */
function monotonePath(points: Array<[number, number]>): string {
  const n = points.length;
  if (n === 0) return "";
  if (n === 1) return `M${points[0][0]},${points[0][1]}`;

  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1][0] - points[i][0]);
    slope.push((points[i + 1][1] - points[i][1]) / dx[i]);
  }
  const tangent: number[] = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    tangent.push(slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2);
  }
  tangent.push(slope[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }
    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      tangent[i] = k * a * slope[i];
      tangent[i + 1] = k * b * slope[i];
    }
  }

  let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const x1 = points[i][0] + dx[i] / 3;
    const y1 = points[i][1] + (tangent[i] * dx[i]) / 3;
    const x2 = points[i + 1][0] - dx[i] / 3;
    const y2 = points[i + 1][1] - (tangent[i + 1] * dx[i]) / 3;
    d += ` C${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${points[i + 1][0].toFixed(1)},${points[i + 1][1].toFixed(1)}`;
  }
  return d;
}

function niceMax(value: number) {
  if (value <= 4) return Math.max(1, Math.ceil(value));
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= value / 4) ?? 10;
  return Math.ceil(value / (step * magnitude)) * step * magnitude;
}

// ---------------------------------------------------------------- UI pieces

const STYLES = `
@keyframes adm-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes adm-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes adm-fade{from{opacity:0}to{opacity:1}}
@keyframes adm-pop{from{opacity:0;transform:rotate(-110deg) scale(.92)}to{opacity:1;transform:none}}
@keyframes adm-grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes adm-growy{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes adm-pulse{0%,100%{opacity:.35;transform:scale(1)}50%{opacity:1;transform:scale(1.5)}}
@keyframes adm-float{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(40px,-28px,0)}}
.adm-rise{animation:adm-rise .65s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0ms)}
.adm-fade{animation:adm-fade .9s ease both;animation-delay:var(--d,0ms)}
.adm-line{stroke-dasharray:1;animation:adm-draw 1.5s ease-out both}
.adm-bar-x{transform-origin:left;animation:adm-grow .9s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0ms)}
.adm-bar-y{transform-origin:bottom;animation:adm-growy .8s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0ms)}
.adm-pop{transform-origin:50% 50%;animation:adm-pop 1.1s cubic-bezier(.2,.7,.2,1) both}
.adm-live{animation:adm-pulse 2s ease-in-out infinite}
.adm-blob{animation:adm-float 18s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.adm-rise,.adm-fade,.adm-line,.adm-bar-x,.adm-bar-y,.adm-pop,.adm-live,.adm-blob{animation:none}}
`;

function Glass({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <div
      className={`adm-rise relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.02] p-5 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl ${className}`}
      style={{ "--d": `${delay}ms` } as CSSProperties}
    >
      <span aria-hidden className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" />
      {children}
    </div>
  );
}

function CardTitle({ eyebrow, title, right }: { eyebrow: string; title: string; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-gold-soft">{eyebrow}</p>
        <h2 className="mt-1 font-serif text-xl font-medium text-cream">{title}</h2>
      </div>
      {right}
    </div>
  );
}

function useCountUp(target: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? 1 : 1000;
    const start = performance.now();
    let frame = 0;
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / duration);
      setValue(progress === 1 ? target : target * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

function CountUp({ to, format = (n) => String(Math.round(n)) }: { to: number; format?: (n: number) => string }) {
  return <>{format(useCountUp(to))}</>;
}

function Sparkline({ values, color = C.gold }: { values: number[]; color?: string }) {
  if (values.length < 2 || Math.max(...values) === 0) {
    return <div className="mt-3 h-8 rounded-full bg-gradient-to-r from-white/5 to-transparent" aria-hidden />;
  }
  const max = Math.max(...values);
  const points = values.map((v, i): [number, number] => [(i / (values.length - 1)) * 100, 30 - (v / max) * 26]);
  const line = monotonePath(points);
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="mt-3 h-8 w-full" aria-hidden>
      <defs>
        <linearGradient id={`spark-${color.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L100,32 L0,32 Z`} fill={`url(#spark-${color.slice(1)})`} />
      <path d={line} pathLength={1} className="adm-line" fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

type Segment = { label: string; value: number; color: string };

function Donut({ segments, size = 168, thickness = 16, children }: { segments: Segment[]; size?: number; thickness?: number; children?: ReactNode }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={thickness} />
        <g className="adm-pop">
          {total > 0 &&
            segments.map((segment) => {
              if (segment.value <= 0) return null;
              const length = (segment.value / total) * circumference;
              const gap = segments.filter((s) => s.value > 0).length > 1 ? 3 : 0;
              const element = (
                <circle
                  key={segment.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth={thickness}
                  strokeLinecap="round"
                  strokeDasharray={`${Math.max(0.5, length - gap)} ${circumference}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += length;
              return element;
            })}
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

function Legend({ segments }: { segments: Segment[] }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  return (
    <ul className="mt-5 space-y-2 text-sm">
      {segments.map((segment) => (
        <li key={segment.label} className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-gray">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: segment.color }} />
            {segment.label}
          </span>
          <span className="tabular-nums text-cream">
            {segment.value}
            <span className="ml-2 text-xs text-gray-soft">{total ? Math.round((segment.value / total) * 100) : 0}%</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function SalesChart({ sales }: { sales: AdminSale[] }) {
  const [metric, setMetric] = useState<"count" | "revenue">("count");
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const W = 720;
  const H = 270;
  const pad = { l: 44, r: 18, t: 18, b: 30 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const values = sales.map((sale) => (metric === "count" ? sale.count : sale.revenue));
  const top = niceMax(Math.max(0, ...values));
  const ticks = top <= 4 ? Array.from({ length: top + 1 }, (_, i) => i) : [0, 1, 2, 3, 4].map((i) => (top / 4) * i);
  const x = (i: number) => pad.l + (sales.length > 1 ? (i / (sales.length - 1)) * innerW : innerW / 2);
  const y = (v: number) => pad.t + innerH * (1 - v / top);
  const points = values.map((v, i): [number, number] => [x(i), y(v)]);
  const line = monotonePath(points);
  const area = points.length ? `${line} L${x(values.length - 1)},${y(0)} L${x(0)},${y(0)} Z` : "";
  const format = (v: number) => (metric === "count" ? String(Math.round(v * 10) / 10) : formatUsd(v));
  const active = hover === null ? null : sales[hover];

  const onMove = (clientX: number) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || sales.length === 0) return;
    const ratio = ((clientX - box.left) / box.width) * W;
    const index = Math.round(((ratio - pad.l) / innerW) * (sales.length - 1));
    setHover(Math.min(sales.length - 1, Math.max(0, index)));
  };

  return (
    <div>
      <div className="mt-4 flex gap-2" role="group" aria-label="Métrica del gráfico">
        {([["count", "Unidades"], ["revenue", "Ingresos"]] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setMetric(value)}
            aria-pressed={metric === value}
            className={`rounded-full border px-4 py-1.5 text-[10px] uppercase tracking-[0.14em] transition ${metric === value ? "border-gold/60 bg-gold/15 text-gold-light" : "border-white/10 text-gray hover:border-gold/40 hover:text-gold-soft"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="relative mt-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-pan-y"
          role="img"
          aria-label="Ventas de los últimos 14 días"
          onMouseMove={(event) => onMove(event.clientX)}
          onTouchMove={(event) => onMove(event.touches[0].clientX)}
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id="adm-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.gold} stopOpacity="0.45" />
              <stop offset="100%" stopColor={C.gold} stopOpacity="0" />
            </linearGradient>
            <linearGradient id="adm-stroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#a8803f" />
              <stop offset="100%" stopColor="#f3d99a" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={pad.l} x2={W - pad.r} y1={y(tick)} y2={y(tick)} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 6" />
              <text x={pad.l - 8} y={y(tick) + 3} textAnchor="end" fontSize="10" fill="#777168">
                {metric === "count" ? Math.round(tick * 10) / 10 : `$${Math.round(tick)}`}
              </text>
            </g>
          ))}

          {sales.map((sale, i) =>
            i % 2 === 0 || i === sales.length - 1 ? (
              <text key={sale.date} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#777168">
                {sale.date.slice(5)}
              </text>
            ) : null,
          )}

          {area && <path d={area} fill="url(#adm-area)" className="adm-fade" />}
          {line && <path d={line} pathLength={1} className="adm-line" fill="none" stroke="url(#adm-stroke)" strokeWidth="3" strokeLinecap="round" />}

          {points.map(([px, py], i) => (
            <circle key={sales[i].date} cx={px} cy={py} r={values[i] > 0 ? 3.5 : 2} fill={values[i] > 0 ? C.gold : "#4a463f"} className="adm-fade" />
          ))}

          {hover !== null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={y(0)} stroke={C.gold} strokeOpacity="0.35" strokeDasharray="4 4" />
              <circle cx={x(hover)} cy={y(values[hover])} r="7" fill={C.gold} fillOpacity="0.25" />
              <circle cx={x(hover)} cy={y(values[hover])} r="4" fill="#0b0906" stroke={C.gold} strokeWidth="2" />
            </g>
          )}
        </svg>

        {active && hover !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 rounded-2xl border border-white/15 bg-black/70 px-3 py-2 text-xs shadow-xl backdrop-blur-md"
            style={{ left: `${Math.min(88, Math.max(12, (x(hover) / W) * 100))}%` }}
          >
            <p className="text-gold-soft">{active.date}</p>
            <p className="mt-0.5 text-cream">
              {active.count} {active.count === 1 ? "unidad" : "unidades"} · {formatUsd(active.revenue)}
            </p>
          </div>
        )}
      </div>
      <p className="sr-only">
        {sales.map((sale) => `${sale.date}: ${sale.count} unidades, ${formatUsd(sale.revenue)}`).join(". ")}
      </p>
      <p className="mt-1 text-right text-[10px] uppercase tracking-[0.16em] text-gray-soft">
        Total del periodo: {format(values.reduce((sum, v) => sum + v, 0))}
      </p>
    </div>
  );
}

function HBar({ label, value, max, color, caption, delay = 0 }: { label: string; value: number; max: number; color: string; caption?: string; delay?: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-gray">{label}</span>
        <span className="tabular-nums text-cream">
          {value}
          {caption && <span className="ml-2 text-xs text-gray-soft">{caption}</span>}
        </span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="adm-bar-x h-full rounded-full"
          style={{ width: `${max ? Math.max(value ? 4 : 0, (value / max) * 100) : 0}%`, background: `linear-gradient(90deg, ${color}99, ${color})`, "--d": `${delay}ms` } as CSSProperties}
        />
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-wide ${STATUS_PILL[status] ?? STATUS_PILL.pending}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {statusLabel(status)}
    </span>
  );
}

function Modal({ labelledBy, onClose, children, wide = false }: { labelledBy: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="adm-fade fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 px-4 py-8 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <div className={`adm-rise relative my-auto w-full ${wide ? "max-w-2xl" : "max-w-md"} rounded-3xl border border-white/15 bg-[#0d0b08]/80 p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl`}>
        <span aria-hidden className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" />
        {children}
      </div>
    </div>
  );
}

function InfoBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm">
      <p className="text-[10px] uppercase tracking-[0.14em] text-gold-soft">{title}</p>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- dashboard

type StatusFilter = "all" | "verify" | "paid" | "closed";
const FILTERS: Array<[StatusFilter, string]> = [
  ["all", "Todos"],
  ["verify", "Por verificar"],
  ["paid", "Pagados"],
  ["closed", "Cerrados"],
];

export function AdminDashboardView({ inventory, orders, subscribers, users: allUsers, sales }: Props) {
  // Admins cannot buy, so they are not customers: keep them out of every customer figure.
  const users = useMemo(() => allUsers.filter((user) => user.role !== "admin"), [allUsers]);
  const [tab, setTab] = useState<"orders" | "customers" | "subscribers">("orders");
  const [confirmOrder, setConfirmOrder] = useState<AdminOrder | null>(null);
  const [rejectingOrder, setRejectingOrder] = useState<AdminOrder | null>(null);
  const [detailOrder, setDetailOrder] = useState<AdminOrder | null>(null);
  const [detailUser, setDetailUser] = useState<AdminUser | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(id);
  }, []);

  const data = useMemo(() => {
    const paid = orders.filter((order) => order.status === "paid");
    const verifying = orders.filter((order) => order.status === "pending_verification");
    const waiting = orders.filter((order) => order.status === "reserved" || order.status === "pending");
    const closed = orders.filter((order) => CLOSED.includes(order.status));
    const live = orders.filter((order) => !CLOSED.includes(order.status));

    const revenue = paid.reduce((sum, order) => sum + order.amountUsd, 0);
    const revenueVes = paid.reduce((sum, order) => sum + (order.amountVes ?? 0), 0);

    const methodMap = new Map<string, number>();
    for (const order of live) methodMap.set(order.paymentMethod, (methodMap.get(order.paymentMethod) ?? 0) + 1);
    const methods: Segment[] = [...methodMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([method, value], i) => ({ label: methodLabel(method), value, color: METHOD_COLORS[i % METHOD_COLORS.length] }));

    const weekday = Array.from({ length: 7 }, () => 0);
    for (const order of orders) weekday[(new Date(order.createdAt).getUTCDay() + 6) % 7] += 1;

    const perDay = sales.map((sale) => orders.filter((order) => order.createdAt.slice(0, 10) === sale.date).length);
    const venezuela = live.filter((order) => /venezuela/i.test(order.country)).length;

    const started = orders.filter((order) => ["pending", "pending_verification", "paid", "refund_required"].includes(order.status)).length;

    type Event = { at: string; icon: "order" | "paid" | "user" | "mail"; text: string };
    const events: Event[] = [
      ...orders.map((order): Event => ({ at: order.createdAt, icon: "order", text: `Nuevo pedido ${CLOSED.includes(order.status) ? "" : pieceLabel(order)} · ${order.name}`.replace("  ", " ") })),
      ...paid.filter((order) => order.paidAt).map((order): Event => ({ at: order.paidAt as string, icon: "paid", text: `Pago confirmado ${pieceLabel(order)} · ${formatUsd(order.amountUsd)}` })),
      ...users.map((user): Event => ({ at: user.createdAt, icon: "user", text: `Nuevo cliente · ${user.name}` })),
      ...subscribers.map((subscriber): Event => ({ at: subscriber.createdAt, icon: "mail", text: `Nuevo suscriptor · ${subscriber.email}` })),
    ]
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, 7);

    return {
      paid, verifying, waiting, closed, revenue, revenueVes, methods, weekday, perDay, venezuela,
      live: live.length, started, events,
      conversion: orders.length ? Math.round((paid.length / orders.length) * 100) : 0,
      ticket: paid.length ? revenue / paid.length : 0,
      refunds: orders.filter((order) => order.status === "refund_required").length,
      topCustomers: [...users].filter((user) => user.totalSpent > 0).sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 5),
    };
  }, [orders, users, subscribers, sales]);

  const filteredOrders = useMemo(() => {
    const text = query.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "verify" && OPEN.includes(order.status)) ||
        (filter === "paid" && order.status === "paid") ||
        (filter === "closed" && CLOSED.includes(order.status));
      const matchesText = !text || [order.name, order.email, pieceLabel(order), order.phone ?? ""].some((field) => field.toLowerCase().includes(text));
      return matchesFilter && matchesText;
    });
  }, [orders, query, filter]);

  const soldPercent = inventory.total ? Math.round((inventory.sold / inventory.total) * 100) : 0;
  const money = (n: number) => formatUsd(n);

  const kpis: Array<{ label: string; value: ReactNode; icon: ReactNode; spark?: number[]; sparkColor?: string }> = [
    { label: "Disponibles", value: `${inventory.remaining} / ${inventory.total}`, icon: <Package size={16} /> },
    { label: "Unidades vendidas", value: <CountUp to={inventory.sold} />, icon: <TrendingUp size={16} />, spark: sales.map((s) => s.count) },
    { label: "Pedidos", value: <CountUp to={orders.length} />, icon: <Activity size={16} />, spark: data.perDay, sparkColor: C.copper },
    { label: "Pagos por verificar", value: <CountUp to={data.verifying.length} />, icon: <Clock size={16} /> },
    { label: "Clientes", value: <CountUp to={users.length} />, icon: <Users size={16} /> },
    { label: "Suscriptores", value: <CountUp to={subscribers.length} />, icon: <Mail size={16} /> },
    { label: "Ingresos", value: <CountUp to={data.revenue} format={money} />, icon: <Wallet size={16} />, spark: sales.map((s) => s.revenue), sparkColor: C.sage },
  ];

  const statusSegments: Segment[] = [
    { label: "Pagados", value: data.paid.length, color: C.gold },
    { label: "En verificación", value: data.verifying.length, color: C.copper },
    { label: "Esperando pago", value: data.waiting.length, color: C.slate },
    { label: "Cerrados", value: data.closed.length, color: C.warm },
  ];

  const funnel = [
    { label: "Pedidos creados", value: orders.length, color: C.slate },
    { label: "Pago iniciado o reportado", value: data.started, color: C.copper },
    { label: "Pagados", value: data.paid.length, color: C.gold },
  ];

  const weekdayMax = Math.max(1, ...data.weekday);
  const topMax = Math.max(1, ...data.topCustomers.map((user) => user.totalSpent));
  const outsideVe = data.live - data.venezuela;

  return (
    <>
      <style>{STYLES}</style>
      <div className="relative isolate overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="adm-blob absolute -left-24 top-10 h-96 w-96 rounded-full bg-gold/15 blur-3xl" />
          <div className="adm-blob absolute right-0 top-[38rem] h-[28rem] w-[28rem] rounded-full bg-[#c98b5b]/10 blur-3xl [animation-delay:-6s]" />
          <div className="adm-blob absolute bottom-20 left-1/3 h-80 w-80 rounded-full bg-[#7f93b5]/10 blur-3xl [animation-delay:-12s]" />
        </div>

        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-12">
          <header className="adm-rise flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-gold-soft">
                <span className="adm-live inline-block h-2 w-2 rounded-full bg-gold" />
                CYDEON — Admin
              </p>
              <h1 className="mt-2 font-serif text-4xl font-medium text-cream sm:text-5xl">Panel</h1>
              <p className="mt-1 text-sm text-gray" suppressHydrationWarning>
                {new Date().toLocaleDateString("es-VE", { weekday: "long", day: "numeric", month: "long" })}
              </p>
            </div>
            <form action="/api/auth/logout" method="POST">
              <button type="submit" className="h-10 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-6 text-[10px] uppercase tracking-[0.16em] text-gold-soft backdrop-blur-md transition hover:border-gold/50 hover:text-gold-light">
                Cerrar sesión
              </button>
            </form>
          </header>

          {data.refunds > 0 && (
            <p className="adm-rise mt-6 rounded-2xl border border-red-400/40 bg-red-400/10 p-4 text-sm text-red-200 backdrop-blur-md" role="alert">
              Pedidos por reembolsar en Stripe: {data.refunds}
            </p>
          )}

          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
            {kpis.map((card, i) => (
              <Glass key={card.label} delay={i * 60} className="p-4 transition duration-300 hover:-translate-y-1 hover:border-gold/40">
                <div className="flex items-center justify-between text-gold-soft">
                  <p className="text-[10px] uppercase tracking-[0.16em]">{card.label}</p>
                  {card.icon}
                </div>
                <p className="mt-3 font-serif text-2xl font-medium text-cream">{card.value}</p>
                {card.spark && <Sparkline values={card.spark} color={card.sparkColor} />}
              </Glass>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Glass className="lg:col-span-2" delay={120}>
              <CardTitle eyebrow="Rendimiento" title="Ventas — últimos 14 días" />
              <SalesChart sales={sales} />
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
                {[
                  ["Ticket promedio", money(data.ticket)],
                  ["Conversión", `${data.conversion}%`],
                  ["Ingresos en Bs", data.revenueVes ? formatBss(data.revenueVes) : "—"],
                  ["Unidades por pedido", orders.length ? (orders.reduce((sum, o) => sum + o.quantity, 0) / orders.length).toFixed(1) : "—"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-gray-soft">{label}</dt>
                    <dd className="mt-1 font-serif text-lg text-cream">{value}</dd>
                  </div>
                ))}
              </dl>
            </Glass>

            <Glass delay={180}>
              <CardTitle eyebrow="Edición limitada" title="Progreso de ventas" />
              <div className="mt-5">
                <Donut
                  size={200}
                  thickness={18}
                  segments={[
                    { label: "Vendidas", value: inventory.sold, color: C.gold },
                    { label: "Disponibles", value: inventory.remaining, color: "rgba(255,255,255,0.1)" },
                  ]}
                >
                  <span className="font-serif text-5xl text-cream">{soldPercent}%</span>
                  <span className="mt-1 text-[10px] uppercase tracking-[0.2em] text-gold-soft">vendido</span>
                </Donut>
              </div>
              <p className="mt-5 text-center text-sm text-gray">
                {inventory.sold} de {inventory.total} piezas · quedan {inventory.remaining}
              </p>
            </Glass>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Glass delay={100}>
              <CardTitle eyebrow="Pedidos" title="Por estado" />
              <div className="mt-5">
                <Donut segments={statusSegments}>
                  <span className="font-serif text-4xl text-cream">{orders.length}</span>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-gold-soft">total</span>
                </Donut>
              </div>
              <Legend segments={statusSegments} />
            </Glass>

            <Glass delay={160}>
              <CardTitle eyebrow="Cobros" title="Métodos de pago" />
              <div className="mt-5">
                <Donut segments={data.methods.length ? data.methods : [{ label: "Sin datos", value: 0, color: C.muted }]}>
                  <span className="font-serif text-4xl text-cream">{data.live}</span>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-gold-soft">activos</span>
                </Donut>
              </div>
              {data.methods.length > 0 ? <Legend segments={data.methods} /> : <p className="mt-5 text-center text-sm text-gray">Aún no hay pagos.</p>}
            </Glass>

            <Glass delay={220}>
              <CardTitle eyebrow="Embudo" title="De reserva a pago" />
              <div className="mt-6 space-y-5">
                {funnel.map((step, i) => (
                  <HBar
                    key={step.label}
                    label={step.label}
                    value={step.value}
                    max={orders.length}
                    color={step.color}
                    delay={i * 150}
                    caption={orders.length ? `${Math.round((step.value / orders.length) * 100)}%` : undefined}
                  />
                ))}
              </div>
              <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-center">
                <p className="text-[10px] uppercase tracking-[0.16em] text-gold-soft">Tasa de pago</p>
                <p className="mt-1 font-serif text-4xl text-gold-light">{data.conversion}%</p>
              </div>
            </Glass>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Glass delay={120}>
              <CardTitle eyebrow="En vivo" title="Actividad reciente" />
              {data.events.length === 0 ? (
                <p className="mt-5 text-sm text-gray">Todavía no hay actividad.</p>
              ) : (
                <ol className="relative mt-5 space-y-4 border-l border-white/10 pl-5">
                  {data.events.map((event, i) => (
                    <li key={`${event.at}-${i}`} className="relative">
                      <span className="absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full border border-gold bg-[#0b0906]" />
                      <p className="text-sm text-cream">{event.text}</p>
                      <p className="text-xs text-gray-soft" suppressHydrationWarning>{relativeTime(event.at, now)}</p>
                    </li>
                  ))}
                </ol>
              )}
            </Glass>

            <Glass delay={180}>
              <CardTitle eyebrow="Clientes" title="Mejores compradores" />
              {data.topCustomers.length === 0 ? (
                <p className="mt-5 text-sm text-gray">Aún no hay compras pagadas.</p>
              ) : (
                <ul className="mt-5 space-y-4">
                  {data.topCustomers.map((user, i) => (
                    <li key={user.id} className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-xs text-gold-light">{initials(user.name)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-sm text-cream">{user.name}</p>
                          <p className="tabular-nums text-sm text-gold-light">{formatUsd(user.totalSpent)}</p>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                          <div className="adm-bar-x h-full rounded-full bg-gradient-to-r from-gold/60 to-gold" style={{ width: `${(user.totalSpent / topMax) * 100}%`, "--d": `${i * 120}ms` } as CSSProperties} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Glass>

            <Glass delay={240}>
              <CardTitle eyebrow="Ritmo" title="Origen y semana" />
              <div className="mt-5">
                <div className="flex justify-between text-xs text-gray">
                  <span>Venezuela · {data.venezuela}</span>
                  <span>Resto · {outsideVe}</span>
                </div>
                <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="adm-bar-x h-full bg-gradient-to-r from-[#c98b5b]/70 to-[#c98b5b]" style={{ width: `${data.live ? (data.venezuela / data.live) * 100 : 0}%` }} />
                  <div className="adm-bar-x h-full bg-gradient-to-r from-[#7f93b5]/70 to-[#7f93b5]" style={{ width: `${data.live ? (outsideVe / data.live) * 100 : 0}%`, "--d": "200ms" } as CSSProperties} />
                </div>
              </div>
              <p className="mt-7 text-[10px] uppercase tracking-[0.16em] text-gold-soft">Pedidos por día de la semana</p>
              <div className="mt-3 flex h-28 items-end gap-2">
                {data.weekday.map((count, i) => (
                  <div key={WEEKDAYS[i]} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <div
                      className="adm-bar-y w-full rounded-t-lg bg-gradient-to-t from-gold/20 to-gold/80"
                      title={`${WEEKDAYS[i]}: ${count}`}
                      style={{ height: `${Math.max(count ? 12 : 4, (count / weekdayMax) * 100)}%`, opacity: count ? 1 : 0.25, "--d": `${i * 70}ms` } as CSSProperties}
                    />
                    <span className="text-[10px] text-gray-soft">{WEEKDAYS[i]}</span>
                  </div>
                ))}
              </div>
            </Glass>
          </div>

          <nav className="mt-10 flex gap-2 overflow-x-auto" aria-label="Secciones del administrador">
            {([
              ["orders", `Pedidos (${orders.length})`],
              ["customers", `Clientes (${users.length})`],
              ["subscribers", `Suscriptores (${subscribers.length})`],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                className={`whitespace-nowrap rounded-full border px-5 py-2.5 text-[11px] uppercase tracking-[0.14em] backdrop-blur-md transition ${tab === value ? "border-gold/60 bg-gold/15 text-gold-light shadow-[0_0_24px_-6px_rgba(229,196,125,0.5)]" : "border-white/10 bg-white/[0.03] text-gray hover:border-gold/30 hover:text-gold-soft"}`}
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
                <>
                  <div className="mb-4 flex flex-wrap items-center gap-3">
                    <label className="relative min-w-[240px] flex-1">
                      <Search size={15} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-soft" />
                      <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Buscar por nombre, correo o teléfono"
                        aria-label="Buscar pedidos"
                        className="h-11 w-full rounded-full border border-white/10 bg-white/[0.04] pl-10 pr-4 text-sm text-cream backdrop-blur-md placeholder:text-gray-soft focus:border-gold/50 focus:outline-none"
                      />
                    </label>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
                      {FILTERS.map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setFilter(value)}
                          aria-pressed={filter === value}
                          className={`rounded-full border px-4 py-2 text-[10px] uppercase tracking-[0.12em] transition ${filter === value ? "border-gold/60 bg-gold/15 text-gold-light" : "border-white/10 text-gray hover:border-gold/30"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-3xl border border-white/10 bg-white/[0.03] shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl">
                    <table className="w-full min-w-[860px] text-left text-sm">
                      <thead className="border-b border-white/10 text-[11px] uppercase tracking-[0.14em] text-gold-soft">
                        <tr><th className="px-4 py-4">Número</th><th className="px-4 py-4">Nombre</th><th className="px-4 py-4">Correo</th><th className="px-4 py-4">Cant.</th><th className="px-4 py-4">Total</th><th className="px-4 py-4">Pago</th><th className="px-4 py-4">Estado</th><th className="px-4 py-4">Fecha</th><th className="px-4 py-4" /></tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {filteredOrders.map((order) => {
                          const whatsapp = getWhatsAppUrl(order.phone, `Hola ${order.name.split(" ")[0]}, te escribimos de CYDEON sobre tu pedido.`);
                          return (
                            <tr key={order.id} className="text-gray transition-colors hover:bg-white/[0.04]">
                              <td className="px-4 py-3 font-serif text-gold-light">{pieceLabel(order)}</td>
                              <td className="px-4 py-3 text-cream">{order.name}</td>
                              <td className="px-4 py-3">{order.email}</td>
                              <td className="px-4 py-3">{order.quantity}</td>
                              <td className="px-4 py-3 tabular-nums">{formatUsd(order.amountUsd)}</td>
                              <td className="px-4 py-3">{methodLabel(order.paymentMethod)}</td>
                              <td className="px-4 py-3"><StatusPill status={order.status} /></td>
                              <td className="px-4 py-3" suppressHydrationWarning>{formatDate(order.createdAt)}</td>
                              <td className="px-4 py-3 text-right">
                                <div className="flex justify-end gap-2">
                                  {whatsapp && (
                                    <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp a ${order.name}`} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-300 transition hover:bg-emerald-400/20">
                                      <MessageCircle size={15} />
                                    </a>
                                  )}
                                  <button type="button" onClick={() => setDetailOrder(order)} className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 px-3 text-[10px] uppercase tracking-wide text-gold-soft transition hover:border-gold hover:text-gold-light">
                                    <Eye size={14} /> Ver detalle
                                  </button>
                                  {OPEN.includes(order.status) && (
                                    <button type="button" onClick={() => setConfirmOrder(order)} className="inline-flex h-9 items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 text-[10px] uppercase tracking-wide text-gold-light transition hover:border-gold hover:bg-gold/20">
                                      <CreditCard size={14} /> Marcar pagado
                                    </button>
                                  )}
                                  {/* Manual payments only: a card order can still be paid through its Stripe session. */}
                                  {order.status === "pending_verification" && (
                                    <button type="button" onClick={() => setRejectingOrder(order)} className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 px-3 text-[10px] uppercase tracking-wide text-gray transition hover:border-red-400/50 hover:text-red-300">
                                      <X size={14} /> Rechazar
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {filteredOrders.length === 0 && <p className="p-8 text-center text-sm text-gray">Ningún pedido coincide con tu búsqueda.</p>}
                  </div>
                </>
              )}
            </section>
          )}

          {tab === "customers" && (
            <section className="mt-6">
              {users.length === 0 ? <p className="text-sm text-gray">Aún no hay clientes.</p> : (
                <div className="overflow-x-auto rounded-3xl border border-white/10 bg-white/[0.03] shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="border-b border-white/10 text-[11px] uppercase tracking-[0.14em] text-gold-soft"><tr><th className="px-4 py-4">Nombre</th><th className="px-4 py-4">Correo</th><th className="px-4 py-4">Rol</th><th className="px-4 py-4">Pedidos</th><th className="px-4 py-4">Unidades</th><th className="px-4 py-4">Gastado</th><th className="px-4 py-4">Se unió</th><th className="px-4 py-4" /></tr></thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {users.map((user) => (
                        <tr key={user.id} className="text-gray transition-colors hover:bg-white/[0.04]">
                          <td className="px-4 py-3"><span className="flex items-center gap-3 text-cream"><span className="flex h-8 w-8 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-[10px] text-gold-light">{initials(user.name)}</span>{user.name}</span></td>
                          <td className="px-4 py-3">{user.email}</td>
                          <td className="px-4 py-3"><span className={`rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-wide ${user.role === "admin" ? "border-gold/50 bg-gold/15 text-gold-light" : "border-white/15 bg-white/5 text-gray"}`}>{user.role}</span></td>
                          <td className="px-4 py-3">{user.orderCount}</td>
                          <td className="px-4 py-3">{user.units}</td>
                          <td className="px-4 py-3 tabular-nums">{formatUsd(user.totalSpent)}</td>
                          <td className="px-4 py-3" suppressHydrationWarning>{formatDate(user.createdAt)}</td>
                          <td className="px-4 py-3 text-right"><button type="button" onClick={() => setDetailUser(user)} className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 px-3 text-[10px] uppercase tracking-wide text-gold-soft transition hover:border-gold hover:text-gold-light"><Eye size={14} /> Ver detalle</button></td>
                        </tr>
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
                <div className="overflow-x-auto rounded-3xl border border-white/10 bg-white/[0.03] shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl">
                  <table className="w-full min-w-[480px] text-left text-sm">
                    <thead className="border-b border-white/10 text-[11px] uppercase tracking-[0.14em] text-gold-soft"><tr><th className="px-4 py-4">Correo</th><th className="px-4 py-4">Se unió</th></tr></thead>
                    <tbody className="divide-y divide-white/[0.06]">{subscribers.map((subscriber) => <tr key={subscriber.id} className="text-gray transition-colors hover:bg-white/[0.04]"><td className="px-4 py-3 text-cream">{subscriber.email}</td><td className="px-4 py-3" suppressHydrationWarning>{formatDate(subscriber.createdAt)}</td></tr>)}</tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {confirmOrder && (
        <Modal labelledBy="payment-confirm-title" onClose={() => setConfirmOrder(null)}>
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
        </Modal>
      )}

      {rejectingOrder && (
        <Modal labelledBy="reject-title" onClose={() => setRejectingOrder(null)}>
          <h2 id="reject-title" className="font-serif text-2xl text-cream">Rechazar pago</h2>
          <p className="mt-3 text-sm leading-6 text-gray">¿Cancelar el pedido <span className="text-gold-light">{pieceLabel(rejectingOrder)}</span> de <span className="text-cream">{rejectingOrder.name}</span>? Sus piezas quedarán disponibles y no se puede deshacer.</p>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={() => setRejectingOrder(null)} className="btn btn-ghost h-10 px-5 text-[10px]">Volver</button>
            <form action={rejectOrder} onSubmit={() => setRejectingOrder(null)}>
              <input type="hidden" name="id" value={rejectingOrder.id} />
              <button type="submit" className="btn btn-solid h-10 justify-center px-5 text-[10px]">Rechazar pedido</button>
            </form>
          </div>
        </Modal>
      )}

      {detailOrder && (
        <Modal labelledBy="order-detail-title" onClose={() => setDetailOrder(null)} wide>
          <button type="button" aria-label="Cerrar detalle del pedido" onClick={() => setDetailOrder(null)} className="absolute right-4 top-4 text-gray hover:text-gold-light"><X size={18} /></button>
          <p className="text-[10px] uppercase tracking-[0.2em] text-gold-soft">Pedido {pieceLabel(detailOrder)}</p>
          <h2 id="order-detail-title" className="mt-2 font-serif text-2xl text-cream">Detalle administrativo</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <InfoBox title="Cliente"><p className="mt-2 text-cream">{detailOrder.name}</p><p className="mt-1 text-gray">{detailOrder.email}</p></InfoBox>
            <InfoBox title="Estado y pago">
              <div className="mt-2"><StatusPill status={detailOrder.status} /></div>
              {detailOrder.stripePaymentIntentId && <p className="mt-2 break-all text-xs text-gray-soft">Stripe: {detailOrder.stripePaymentIntentId}</p>}
              <p className="mt-2 text-gray">{methodLabel(detailOrder.paymentMethod)}</p>
              {detailOrder.paymentReference && <p className="mt-1 break-all text-xs text-gray-soft">Ref.: {detailOrder.paymentReference}</p>}
            </InfoBox>
            <InfoBox title="Dirección de envío">
              <p className="mt-2 text-cream">{detailOrder.shippingAddress || detailOrder.address}</p>
              <p className="mt-1 text-gray">{detailOrder.shippingMunicipality || detailOrder.city}{detailOrder.shippingState ? `, ${detailOrder.shippingState}` : ""}</p>
              <p className="mt-1 text-gray">{detailOrder.country} · {detailOrder.postalCode}</p>
              {detailOrder.shippingAgency && <p className="mt-2 text-gold-soft">Agencia: {detailOrder.shippingAgency}</p>}
            </InfoBox>
            <InfoBox title="Contacto y pedido">
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-cream">{detailOrder.phone || "Sin teléfono registrado"}</p>
                {getWhatsAppUrl(detailOrder.phone, `Hola ${detailOrder.name.split(" ")[0]}, te escribimos de CYDEON sobre tu pedido ${pieceLabel(detailOrder)}.`) && (
                  <a
                    href={getWhatsAppUrl(detailOrder.phone, `Hola ${detailOrder.name.split(" ")[0]}, te escribimos de CYDEON sobre tu pedido ${pieceLabel(detailOrder)}.`)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 text-[10px] uppercase tracking-wide text-emerald-300 transition hover:bg-emerald-400/20"
                  >
                    <MessageCircle size={14} /> WhatsApp
                  </a>
                )}
              </div>
              <p className="mt-1 text-gray">Cédula: {detailOrder.nationalId || "No registrada"}</p>
              <p className="mt-1 text-gray">Cantidad: {detailOrder.quantity}</p>
              <p className="mt-1 text-gold-light">{formatUsd(detailOrder.amountUsd)}{detailOrder.amountVes ? ` · ${formatBss(detailOrder.amountVes)}` : ""}</p>
            </InfoBox>
          </div>
          {detailOrder.shippingReference && <p className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-xs text-gray-soft"><strong className="text-gold-soft">Referencia de ubicación:</strong> {detailOrder.shippingReference}</p>}
          <button type="button" onClick={() => setDetailOrder(null)} className="btn btn-ghost mt-6 h-10 w-full justify-center text-[10px]">Cerrar detalle</button>
        </Modal>
      )}

      {detailUser && (
        <Modal labelledBy="user-detail-title" onClose={() => setDetailUser(null)} wide>
          <button type="button" aria-label="Cerrar detalle del cliente" onClick={() => setDetailUser(null)} className="absolute right-4 top-4 text-gray hover:text-gold-light"><X size={18} /></button>
          <p className="text-[10px] uppercase tracking-[0.2em] text-gold-soft">Cliente registrado</p>
          <h2 id="user-detail-title" className="mt-2 font-serif text-2xl text-cream">{detailUser.name}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <InfoBox title="Contacto">
              <p className="mt-2 text-cream">{detailUser.email}</p>
              <p className="mt-1 text-gray">Teléfono: {detailUser.phone || "No registrado"}</p>
              {detailUser.phone && getWhatsAppUrl(detailUser.phone) ? (
                <a href={getWhatsAppUrl(detailUser.phone)!} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-9 items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-4 text-[10px] uppercase tracking-wide text-emerald-300 transition hover:bg-emerald-400/20"><MessageCircle size={15} strokeWidth={1.6} /> Escribir por WhatsApp</a>
              ) : null}
              <p className="mt-2 text-gray">ID: {detailUser.id}</p>
            </InfoBox>
            <InfoBox title="Cuenta"><p className="mt-2 text-cream">Rol: {detailUser.role}</p><p className="mt-1 text-gray">Acceso: {detailUser.provider}</p><p className="mt-1 text-gray">Correo: {detailUser.emailVerified ? "Verificado" : "Sin verificar"}</p></InfoBox>
          </div>
          <div className="mt-4"><InfoBox title="Resumen"><p className="mt-2 text-gray">{detailUser.orderCount} pedidos · {detailUser.units} unidades · {formatUsd(detailUser.totalSpent)} gastados</p><p className="mt-1 text-gray" suppressHydrationWarning>Registrado el {formatDate(detailUser.createdAt)}</p></InfoBox></div>
          <div className="mt-4">
            <p className="text-[10px] uppercase tracking-[0.14em] text-gold-soft">Historial de pedidos</p>
            {detailUser.orders.length === 0 ? <p className="mt-3 text-sm text-gray">Sin pedidos registrados.</p> : (
              <ul className="mt-3 divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                {detailUser.orders.map((order) => <li key={order.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm"><span className="text-gold-light">{pieceLabel(order)}</span><span className="text-gray">×{order.quantity} · {formatUsd(order.amountUsd)}</span><StatusPill status={order.status} /></li>)}
              </ul>
            )}
          </div>
          <button type="button" onClick={() => setDetailUser(null)} className="btn btn-ghost mt-6 h-10 w-full justify-center text-[10px]">Cerrar detalle</button>
        </Modal>
      )}
    </>
  );
}
