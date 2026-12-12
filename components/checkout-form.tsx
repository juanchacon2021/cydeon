"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { placeOrder, type PlaceOrderState } from "@/lib/actions";
import { PRODUCT } from "@/lib/config";
import { formatBss, formatUsd } from "@/lib/format";
import { CapVisual } from "./cap-visual";

const inputClass =
  "h-11 w-full border border-goldline bg-black px-4 text-sm text-cream placeholder:text-gray-soft focus:border-gold focus:outline-none";
const labelClass =
  "mb-1.5 block text-[11px] uppercase tracking-[0.14em] text-gold-soft";

type CheckoutFormProps = {
  remaining: number;
  soldOut: boolean;
  defaultName: string;
  defaultEmail: string;
  region?: "VE" | "US";
  bcvUsdRate?: number | null;
};

export function CheckoutForm({
  remaining,
  soldOut,
  defaultName,
  defaultEmail,
  region = "US",
  bcvUsdRate = null,
}: CheckoutFormProps) {
  const [state, formAction, pending] = useActionState<PlaceOrderState, FormData>(
    placeOrder,
    {},
  );
  const [quantity, setQuantity] = useState(1);
  const [shippingMethod, setShippingMethod] = useState("agency");
  const [paymentMethod, setPaymentMethod] = useState(region === "VE" ? "pagomovil" : "card");
  const maxQty = Math.max(1, Math.min(PRODUCT.maxPerOrder, remaining));
  const total = quantity * PRODUCT.priceUsd;
  const totalBss = bcvUsdRate ? total * bcvUsdRate : null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-16 sm:px-10 lg:px-16">
      <header className="mb-12 text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-gold-soft">
          Edición 001 · Compra segura
        </p>
        <h1 className="mt-3 font-serif text-4xl font-medium text-cream sm:text-5xl">
          Reserva tu pieza
        </h1>
        <p className="mt-3 text-sm text-gray">
          Tu número se asigna en orden de compra.
        </p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <form action={formAction} className="space-y-10">
          {/* Shipping */}
          <section>
            <h2 className="mb-5 font-serif text-xl font-medium text-cream">
              {region === "VE" ? "Entrega MRW" : "Datos de envío"}
            </h2>

            {region === "VE" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="name" className={labelClass}>Nombre completo</label>
                  <input id="name" name="name" required autoComplete="name" defaultValue={defaultName} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="nationalId" className={labelClass}>Cédula</label>
                  <input id="nationalId" name="nationalId" required placeholder="V-12345678" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="phone" className={labelClass}>Teléfono / WhatsApp</label>
                  <input id="phone" name="phone" required type="tel" placeholder="0412-1234567" className={inputClass} />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="email" className={labelClass}>Correo electrónico</label>
                  <input id="email" name="email" required type="email" autoComplete="email" defaultValue={defaultEmail} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="shippingMethod" className={labelClass}>Modalidad MRW</label>
                  <select id="shippingMethod" name="shippingMethod" value={shippingMethod} onChange={(event) => setShippingMethod(event.target.value)} className={inputClass}>
                    <option value="agency">Retiro en agencia MRW</option>
                    <option value="home">Entrega a domicilio</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="state" className={labelClass}>Estado</label>
                  <input id="state" name="state" required placeholder="Distrito Capital" className={inputClass} />
                </div>

                {shippingMethod === "agency" ? (
                  <>
                    <div>
                      <label htmlFor="city" className={labelClass}>Ciudad</label>
                      <input id="city" name="city" required placeholder="Caracas" className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="shippingAgency" className={labelClass}>Agencia MRW</label>
                      <input id="shippingAgency" name="shippingAgency" required placeholder="MRW Caracas — Centro" className={inputClass} />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label htmlFor="municipality" className={labelClass}>Municipio / Parroquia</label>
                      <input id="municipality" name="municipality" required className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="address" className={labelClass}>Dirección exacta</label>
                      <input id="address" name="address" required autoComplete="street-address" className={inputClass} placeholder="Calle Founder 123" />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="shippingReference" className={labelClass}>Referencia de ubicación</label>
                      <input id="shippingReference" name="shippingReference" required placeholder="Cerca de..., edificio, piso, apartamento" className={inputClass} />
                    </div>
                  </>
                )}

                <input type="hidden" name="country" value="Venezuela" />
                <input type="hidden" name="postalCode" value="N/A" />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="name" className={labelClass}>Nombre completo</label>
                  <input id="name" name="name" required autoComplete="name" defaultValue={defaultName} className={inputClass} />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="email" className={labelClass}>Correo electrónico</label>
                  <input id="email" name="email" required type="email" autoComplete="email" defaultValue={defaultEmail} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="country" className={labelClass}>País</label>
                  <input id="country" name="country" required defaultValue="United States" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="postalCode" className={labelClass}>Código postal</label>
                  <input id="postalCode" name="postalCode" required autoComplete="postal-code" placeholder="10001" className={inputClass} />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="address" className={labelClass}>Dirección</label>
                  <input id="address" name="address" required autoComplete="street-address" placeholder="123 Founder Ave" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="city" className={labelClass}>Ciudad</label>
                  <input id="city" name="city" required autoComplete="address-level2" placeholder="Nueva York" className={inputClass} />
                </div>
                <input type="hidden" name="shippingMethod" value="us_delivery" />
              </div>
            )}
          </section>

          {/* Payment */}
          <section>
            <h2 className="mb-5 font-serif text-xl font-medium text-cream">Método de pago</h2>

            {region === "VE" ? (
              <div className="space-y-3">
                {[
                  ["pagomovil", "Pago móvil", "Banco genérico · Teléfono · Cédula"],
                  ["transferencia", "Transferencia bancaria", "Banco genérico · Cuenta pendiente de actualización"],
                  ["binance", "Binance Pay", "ID / correo genérico pendiente de actualización"],
                  ["zelle", "Zelle", "Correo genérico pendiente de actualización"],
                ].map(([value, label, detail]) => (
                  <label key={value} className="flex cursor-pointer items-center gap-3 border border-goldline bg-surface px-4 py-3 transition-colors has-[:checked]:border-gold">
                    <input type="radio" name="paymentMethod" value={value} checked={paymentMethod === value} onChange={() => setPaymentMethod(value)} className="accent-[#c9a15b]" />
                    <span className="flex-1 text-sm text-cream">{label}</span>
                    <span className="text-xs text-gray-soft">{detail}</span>
                  </label>
                ))}

                <div>
                  <label htmlFor="paymentReference" className={labelClass}>Referencia o comprobante</label>
                  <input id="paymentReference" name="paymentReference" required placeholder="Número de referencia, ID Binance, captura o Zelle" className={inputClass} />
                </div>

                {totalBss && (
                  <p className="border border-goldhair bg-gold/[0.04] px-4 py-3 text-sm text-gold-light">
                    Total estimado: {formatBss(totalBss)} según tasa BCV.
                  </p>
                )}
                <p className="text-xs leading-relaxed text-gray-soft">
                  El pedido quedará pendiente hasta verificar el comprobante. Los datos bancarios genéricos deben reemplazarse antes de recibir pagos reales.
                </p>
              </div>
            ) : (
              <div>
                <label className="flex cursor-pointer items-center gap-3 border border-goldline bg-surface px-4 py-3 transition-colors has-[:checked]:border-gold">
                  <input type="radio" name="paymentMethod" value="card" checked={paymentMethod === "card"} onChange={() => setPaymentMethod("card")} className="accent-[#c9a15b]" />
                  <span className="flex-1 text-sm text-cream">Tarjeta (Stripe)</span>
                  <span className="text-xs text-gray-soft">Visa · MC · Amex</span>
                </label>
                <p className="mt-4 border border-goldline bg-gold/[0.04] px-4 py-3 text-xs leading-relaxed text-gray">
                  Pago seguro procesado por Stripe. Serás redirigido al Checkout oficial.
                </p>
              </div>
            )}
          </section>

          <input type="hidden" name="quantity" value={quantity} />
          <input type="hidden" name="region" value={region} />
          <input type="hidden" name="bcvUsdRate" value={bcvUsdRate ?? ""} />

          {state?.status === "error" && (
            <p
              role="alert"
              className="border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {state.message}
            </p>
          )}

          <button
            type="submit"
            disabled={pending || soldOut}
            className="btn btn-solid h-12 w-full justify-center px-6 text-[12px] disabled:opacity-40"
          >
            {pending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : soldOut ? (
              "Agotado"
            ) : (
              <>
                {region === "VE"
                  ? `Enviar pedido — ${formatUsd(total)}${totalBss ? ` / ${formatBss(totalBss)}` : ""}`
                  : `Reservar ${quantity > 1 ? `${quantity} piezas` : "tu pieza"} — ${formatUsd(total)}`}
              </>
            )}
          </button>
        </form>

        {/* Order summary */}
        <aside className="h-fit border border-goldline bg-surface p-6">
          <h2 className="font-serif text-xl font-medium text-cream">
            Resumen del pedido
          </h2>

          <div className="mt-5 flex gap-4">
            <CapVisual className="h-20 w-20 shrink-0" />
            <div className="flex-1">
              <p className="font-serif text-lg font-medium text-cream">
                {PRODUCT.name}
              </p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-gold-soft">
                {PRODUCT.edition}
              </p>
              <div className="mt-3 inline-flex items-center border border-goldline">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={soldOut}
                  className="px-3 py-1.5 text-gray transition-colors hover:text-gold-light disabled:opacity-40"
                  aria-label="Disminuir cantidad"
                >
                  −
                </button>
                <span className="w-9 text-center text-sm tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={soldOut || quantity >= maxQty}
                  className="px-3 py-1.5 text-gray transition-colors hover:text-gold-light disabled:opacity-40"
                  aria-label="Aumentar cantidad"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-goldhair pt-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray">Precio unitario</dt>
              <dd className="tabular-nums text-cream">
                {formatUsd(PRODUCT.priceUsd)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray">Cantidad</dt>
              <dd className="tabular-nums text-cream">{quantity}</dd>
            </div>
            <div className="flex justify-between border-t border-goldhair pt-3 text-base">
              <dt className="text-cream">Total</dt>
              <dd className="text-right font-medium tabular-nums text-gold-light">
                {formatUsd(total)}
                {region === "VE" && totalBss ? (
                  <span className="block text-xs text-gray-soft">≈ {formatBss(totalBss)}</span>
                ) : null}
              </dd>
            </div>
          </dl>

          <p className="mt-5 text-xs leading-relaxed text-gray">
            {soldOut
              ? "La edición 001 está agotada."
              : `Quedan ${remaining} de ${PRODUCT.totalUnits} piezas.`}
            &nbsp;Numeradas individualmente, nunca reproducidas.
          </p>
        </aside>
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-3" aria-label="Garantías de compra">
        <div className="border border-goldhair bg-surface px-4 py-3 text-center text-xs text-gray">
          <strong className="block text-gold-light">Pago seguro</strong>
          Conexión cifrada
        </div>
        <div className="border border-goldhair bg-surface px-4 py-3 text-center text-xs text-gray">
          <strong className="block text-gold-light">Edición limitada</strong>
          100 piezas numeradas
        </div>
        <div className="border border-goldhair bg-surface px-4 py-3 text-center text-xs text-gray">
          <strong className="block text-gold-light">Atención directa</strong>
          Soporte por WhatsApp
        </div>
      </div>

      <p className="mt-10 text-center text-xs text-gray-soft">
        <Link href="/#collection" className="transition-colors hover:text-gold-light">
          ← Volver a la colección
        </Link>
      </p>
    </div>
  );
}
