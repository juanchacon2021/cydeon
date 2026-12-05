import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./reveal";
import { CountUp } from "./count-up";

// Single source of truth for the counter — update these values to change it.
const TOTAL_UNITS = 100;
const AVAILABLE_UNITS = 100;

export function LimitedEdition() {
  return (
    <section id="legacy" className="relative border-t border-goldhair bg-black">
      {/* Black marble with gold veins */}
      <div className="absolute inset-0 overflow-hidden">
        <Image
          src="/images/cydeon-marble.jpg"
          alt=""
          fill
          className="object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/40" />
      </div>

      <div className="relative mx-auto grid max-w-[1440px] items-center gap-12 px-6 py-16 sm:px-10 lg:grid-cols-2 lg:px-16">
        {/* Launch info */}
        <Reveal>
          <p className="text-[12px] uppercase tracking-[0.2em] text-gold-soft sm:text-[13px]">
            First Launch
          </p>
          <h2 className="mt-4 font-serif text-5xl font-medium leading-[1.1] text-cream sm:text-6xl lg:text-[64px]">
            100 limited
            <br />
            edition caps
          </h2>
          <p className="mt-5 text-[13px] uppercase tracking-[0.16em] text-gold-soft sm:text-[14px]">
            Once it&apos;s gone, it&apos;s gone forever.
          </p>
          <a
            href="#access"
            className="btn btn-ghost mt-7 h-10 w-[150px] px-5 text-[12px]"
          >
            Learn more
            <ArrowRight size={14} strokeWidth={1.5} />
          </a>
        </Reveal>

        {/* Counter plaque */}
        <Reveal delay={120} className="lg:justify-self-end">
          <div className="relative w-full max-w-[500px] border border-goldline bg-black/60 px-8 py-8 text-center backdrop-blur-sm">
            <p className="text-[12px] uppercase tracking-[0.24em] text-gold-soft">
              Available
            </p>
            <p className="mt-3 font-serif text-5xl font-medium tracking-[0.08em] text-gold-metal sm:text-6xl">
              <CountUp to={AVAILABLE_UNITS} /> / {TOTAL_UNITS}
            </p>
            <p className="mt-3 text-[12px] uppercase tracking-[0.24em] text-gold-soft">
              Units worldwide
            </p>

            {/* Luminous reflection below the plaque */}
            <div className="absolute -bottom-2 left-1/2 h-6 w-4/5 -translate-x-1/2 rounded-full bg-gold/20 blur-md" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
