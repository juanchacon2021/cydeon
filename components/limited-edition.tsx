import Image from "next/image";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./reveal";
import { InventoryCounter } from "./inventory-counter";

function CounterFallback() {
  return (
    <div className="relative w-full max-w-[500px] border border-goldline bg-black/60 px-8 py-8 text-center backdrop-blur-sm">
      <p className="text-[12px] uppercase tracking-[0.24em] text-gold-soft">
        Disponible
      </p>
      <p className="mt-3 font-serif text-5xl font-medium text-gold-metal/50 sm:text-6xl">
        — / 100
      </p>
      <p className="mt-3 text-[12px] uppercase tracking-[0.24em] text-gold-soft">
        Unidades disponibles
      </p>
    </div>
  );
}

export function LimitedEdition() {
  return (
    <section id="legacy" className="relative border-t border-goldhair bg-black">
      {/* Black marble with gold veins */}
      <div className="absolute inset-0 overflow-hidden">
        <Image
          src="/images/cydeon-marble.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/40" />
      </div>

      <div className="relative mx-auto grid max-w-[1440px] items-center gap-12 px-6 py-16 sm:px-10 lg:grid-cols-2 lg:px-16">
        {/* Launch info */}
        <Reveal>
          <p className="text-[12px] uppercase tracking-[0.2em] text-gold-soft sm:text-[13px]">
            Primer lanzamiento
          </p>
          <h2 className="mt-4 font-serif text-5xl font-medium leading-[1.1] text-cream sm:text-6xl lg:text-[64px]">
            100 gorras
            <br />
            de edición limitada
          </h2>
          <p className="mt-5 text-[13px] uppercase tracking-[0.16em] text-gold-soft sm:text-[14px]">
            Cuando se agoten, se habrán acabado para siempre.
          </p>
          <a
            href="/checkout"
            className="btn btn-ghost mt-7 h-10 w-[150px] px-5 text-[12px]"
          >
            Conocer más
            <ArrowRight size={14} strokeWidth={1.5} />
          </a>
        </Reveal>

        {/* Live counter plaque */}
        <div className="lg:justify-self-end">
          <Suspense fallback={<CounterFallback />}>
            <InventoryCounter />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
