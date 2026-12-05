import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./reveal";

export function Hero() {
  return (
    <section id="home" className="relative overflow-hidden">
      {/* Cinematic dark background */}
      <div className="absolute inset-0">
        <Image
          src="/images/cydeon-hero-bg.jpg"
          alt=""
          fill
          priority
          className="object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/30" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black to-transparent" />
      </div>

      <div className="relative mx-auto grid min-h-[calc(100vh-80px)] max-w-[1440px] items-center gap-10 px-6 py-16 sm:px-10 lg:grid-cols-[44%_56%] lg:gap-4 lg:px-16">
        {/* Left — copy */}
        <Reveal className="relative z-10">
          <p className="text-[12px] uppercase tracking-[0.24em] text-gold-dim sm:text-[13px]">
            Born to leave a legacy
          </p>
          <span className="mt-3 block h-px w-7 bg-gold" />

          <h1 className="mt-6 font-serif text-[clamp(3.5rem,9vw,6.5rem)] font-medium leading-none tracking-[0.12em] text-gold-metal">
            CYDEON
          </h1>

          <p className="mt-6 font-serif text-xl leading-snug text-cream sm:text-2xl">
            The legend is not created,
            <br />
            it&apos;s remembered.
          </p>

          {/* Ornamental separator */}
          <div className="mt-8 flex items-center gap-3">
            <span className="h-px w-14 bg-goldline" />
            <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
            <span className="h-px w-14 bg-goldline" />
          </div>

          <p className="mt-8 text-[12px] uppercase leading-[1.8] tracking-[0.2em] text-gray sm:text-[13px]">
            The first edition has arrived
            <br />
            100 limited edition caps
          </p>

          <a
            href="#access"
            className="btn btn-ghost mt-9 h-11 w-[188px] px-6 text-[12px]"
          >
            Join the Legacy
            <ArrowRight size={15} strokeWidth={1.5} />
          </a>
        </Reveal>

        {/* Right — phoenix */}
        <Reveal delay={120} className="relative">
          <div className="relative mx-auto aspect-square w-full max-w-[560px]">
            {/* ambient glow */}
            <div className="absolute inset-[10%] rounded-full bg-gold/10 blur-[90px]" />
            {/* ornamental circles */}
            <div className="absolute inset-[4%] rounded-full border border-goldhair" />
            <div className="absolute inset-[12%] rounded-full border border-goldhair" />

            <Image
              src="/images/cydeon-phoenix.png"
              alt="CYDEON golden phoenix"
              fill
              priority
              className="object-contain p-6"
            />

            <div className="absolute inset-x-0 bottom-5 text-center font-serif text-2xl tracking-[0.45em] text-gold/60">
              CD
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
