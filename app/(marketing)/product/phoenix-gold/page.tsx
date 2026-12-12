import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Cap3DViewer } from "@/components/cap-3d-viewer";
import { GoldParticles } from "@/components/particles";
import { BOX_INCLUDES, PRODUCT, PRODUCT_SPECS } from "@/lib/config";
import { formatUsd } from "@/lib/format";

export const metadata: Metadata = {
  title: "Phoenix Gold — CYDEON",
  description:
    "CYDEON DROP 001 — Phoenix Gold Founder Edition. 100 numbered pieces, never reproduced.",
};

export default function ProductPage() {
  return (
    <div className="relative">
      <GoldParticles />

      <div className="relative mx-auto max-w-6xl px-6 py-14 sm:px-10">
        {/* Back */}
        <Link
          href="/#collection"
          className="text-xs tracking-[0.1em] text-gray-soft transition-colors hover:text-gold-light"
        >
          ← Volver a la colección
        </Link>

        {/* Main */}
        <div className="mt-8 grid items-center gap-12 lg:grid-cols-2">
          {/* 3D viewer */}
          <div className="relative mx-auto aspect-square w-full max-w-[520px]">
            <div className="absolute inset-[10%] rounded-full bg-gold/10 blur-[90px] animate-pulse-glow" />
            <div className="absolute inset-[9%] rounded-full border border-goldhair" />
            <div className="absolute inset-[17%] rounded-full border border-dashed border-goldline animate-spin-slow" />
            <div className="absolute inset-0">
              <Cap3DViewer />
            </div>
          </div>

          {/* Info */}
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-gold-soft">
              {PRODUCT.edition} · Drop 001
            </p>
            <h1 className="mt-4 font-serif text-5xl font-medium leading-none tracking-wide text-gold-metal-shimmer sm:text-6xl">
              {PRODUCT.name}
            </h1>

            <p className="mt-5 font-serif text-2xl text-cream">
              {formatUsd(PRODUCT.priceUsd)}
            </p>

            <p className="mt-6 max-w-md text-[14px] leading-relaxed text-gray">
              Una gorra estructurada de seis paneles, confeccionada en algodón negro premium,
              con el águila CYDEON y el monograma CD bordados en hilo dorado
              metálico. Numerada individualmente del 001 al 100: cuando se agoten,
              no volverán a fabricarse.
            </p>

            {/* Specs */}
            <ul className="mt-8 grid max-w-md grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {PRODUCT_SPECS.map((spec) => (
                <li
                  key={spec}
                  className="flex items-start gap-2.5 text-[12px] text-gray"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />
                  {spec}
                </li>
              ))}
            </ul>

            {/* Numbering */}
            <div className="mt-8 flex items-center gap-4">
              <span className="font-serif text-lg tracking-[0.08em] text-gold-light">
                001/100
              </span>
              <span className="h-px flex-1 max-w-[120px] bg-goldline" />
              <span className="font-serif text-lg tracking-[0.08em] text-gold-light">
                100/100
              </span>
            </div>

            <Link
              href="/checkout"
              className="btn btn-ghost mt-9 h-11 w-[210px] px-6 text-[11px]"
            >
              Reserva la tuya
              <ArrowRight size={15} strokeWidth={1.5} />
            </Link>

            <p className="mt-4 max-w-md text-xs leading-relaxed text-gray-soft">
              Limitada a {PRODUCT.totalUnits} piezas. Tu número se asigna según el orden
              de compra y se confirma al finalizar el pedido.
            </p>
          </div>
        </div>

        {/* What's in the box */}
        <section className="mt-20 border-t border-goldhair pt-14">
          <p className="text-[11px] uppercase tracking-[0.24em] text-gold-soft">
            Unboxing
          </p>
          <h2 className="mt-3 font-serif text-3xl font-medium text-cream sm:text-4xl">
            Contenido
          </h2>

          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {BOX_INCLUDES.map((item) => (
              <li
                key={item}
                className="border border-goldline bg-surface p-5 text-sm text-gray"
              >
                <span className="mb-3 block h-1.5 w-1.5 rotate-45 bg-gold" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
