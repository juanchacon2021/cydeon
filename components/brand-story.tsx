import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./reveal";
import { BrandFeatures } from "./brand-features";

export function BrandStory() {
  return (
    <section id="our-story" className="border-t border-goldhair bg-black">
      <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-6 py-20 sm:px-10 lg:grid-cols-[40%_26%_1fr] lg:gap-10 lg:px-16">
        {/* Editorial */}
        <Reveal>
          <p className="text-[11px] uppercase tracking-[0.2em] text-gold-soft">
            Our Story
          </p>
          <h2 className="mt-4 font-serif text-3xl font-medium leading-[1.15] text-cream sm:text-4xl">
            Not just a brand.
            <br />
            It&apos;s a <span className="text-gold-metal">legacy.</span>
          </h2>
          <p className="mt-6 max-w-[320px] text-[13px] leading-relaxed text-gray">
            CYDEON nace para quienes no siguen caminos, los crean. Cada pieza
            representa disciplina, ambición y la mentalidad de dejar huella en
            todo lo que hacemos.
          </p>
          <a
            href="#legacy"
            className="btn btn-ghost mt-8 h-9 w-[190px] px-5 text-[10px]"
          >
            Discover our story
            <ArrowRight size={14} strokeWidth={1.5} />
          </a>
        </Reveal>

        {/* Monumental portal */}
        <Reveal delay={100}>
          <div className="relative mx-auto aspect-[3/5] w-full max-w-[260px] overflow-hidden">
            <Image
              src="/images/cydeon-portal.webp"
              alt="Monumental portal"
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/40" />
          </div>
        </Reveal>

        {/* Features */}
        <Reveal delay={160}>
          <BrandFeatures />
        </Reveal>
      </div>
    </section>
  );
}
