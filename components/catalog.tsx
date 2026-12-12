import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Cap3DViewer } from "./cap-3d-viewer";
import { GoldParticles } from "./particles";
import { Reveal } from "./reveal";
import { Parallax } from "./parallax";

const SPECS = [
  "Twill premium — 100% algodón",
  "Bordado 3D de alta densidad",
  "Hilo metálico dorado",
  "Placa metálica premium",
  "Visera estructurada",
  "Acabados de lujo",
];

export function Catalog() {
  return (
    <section
      id="collection"
      className="relative overflow-hidden border-t border-goldhair bg-ink"
    >
      <GoldParticles />

      <div className="relative mx-auto max-w-[1440px] px-6 py-20 sm:px-10 lg:px-16 lg:py-28">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          {/* Product visual */}
          <Reveal direction="left" className="order-2 lg:order-1">
            <Parallax speed={0.04}>
              <div className="relative mx-auto aspect-square w-full max-w-[480px]">
                <div className="absolute inset-[10%] rounded-full bg-gold/10 blur-[80px] animate-pulse-glow" />
                <div className="absolute inset-[9%] rounded-full border border-goldhair" />
                <div className="absolute inset-[17%] rounded-full border border-dashed border-goldline animate-spin-slow" />
                <div className="absolute inset-0">
                  <Cap3DViewer />
                </div>
              </div>
            </Parallax>
          </Reveal>

          {/* Product info */}
          <Reveal direction="right" className="order-1 lg:order-2">
            <p className="text-[11px] uppercase tracking-[0.24em] text-gold-soft">
              Drop 001 · Edición Founder
            </p>
            <h2 className="mt-4 font-serif text-5xl font-medium leading-none tracking-wide text-gold-metal-shimmer sm:text-6xl">
              Phoenix Gold
            </h2>

            <p className="mt-6 max-w-md text-[13px] leading-relaxed text-gray">
              El primer — y único — producto de DROP 001. Cien piezas numeradas,
              cada una será coleccionable desde el primer día y nunca se reproducirá.
            </p>

            <ul className="mt-8 grid max-w-md grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {SPECS.map((spec) => (
                <li
                  key={spec}
                  className="flex items-center gap-2.5 text-[12px] text-gray"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />
                  {spec}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex items-center gap-4">
              <span className="font-serif text-lg tracking-[0.08em] text-gold-light">
                001/100
              </span>
              <span className="h-px flex-1 max-w-[120px] bg-goldline" />
              <span className="font-serif text-lg tracking-[0.08em] text-gold-light">
                100/100
              </span>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-6">
              <Link
                href="/checkout"
                className="btn btn-ghost h-11 w-[200px] px-6 text-[11px]"
              >
                Reserva la tuya
                <ArrowRight size={15} strokeWidth={1.5} />
              </Link>
              <Link
                href="/product/phoenix-gold"
                className="text-xs tracking-[0.1em] text-gold-soft transition-colors hover:text-gold-light"
              >
                Ver todos los detalles →
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
