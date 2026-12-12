import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./reveal";
import { BrandFeatures } from "./brand-features";

export function BrandStory() {
  return (
    <section id="our-story" className="border-t border-goldhair bg-black">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid lg:grid-cols-[40%_26%_34%]">
          {/* Editorial */}
          <div className="px-6 py-16 sm:px-10 lg:px-16 lg:pr-10 lg:py-24">
            <Reveal>
              <p className="text-[12px] uppercase tracking-[0.2em] text-gold-soft sm:text-[13px]">
                Nuestra historia
              </p>
              <h2 className="mt-4 font-serif text-4xl font-medium leading-[1.15] text-cream sm:text-5xl lg:text-[54px]">
                No es solo una marca.
                <br />
                Es un <span className="text-gold-metal">legado.</span>
              </h2>
              <p className="mt-6 max-w-[360px] text-[15px] leading-relaxed text-gray sm:text-base">
                CYDEON nace para quienes no siguen caminos, los crean. Cada
                pieza representa disciplina, ambición y la mentalidad de dejar
                huella en todo lo que hacemos.
              </p>
              <a
                href="#legacy"
                className="btn btn-ghost mt-8 h-10 w-[210px] px-5 text-[12px]"
              >
                Conoce nuestra historia
                <ArrowRight size={14} strokeWidth={1.5} />
              </a>
            </Reveal>
          </div>

          {/* Monumental portal — full-height column, edge to edge */}
          <div className="relative h-[420px] overflow-hidden lg:h-auto lg:min-h-full">
            <Image
              src="/images/cydeon-portal.webp"
              alt="Portal monumental"
              fill
              sizes="(max-width: 1023px) 100vw, 26vw"
              className="object-cover object-[50%_55%]"
            />
            {/* Blend into the surrounding black */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60" />
            <div className="absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-black to-transparent" />
            <div className="absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-black to-transparent" />
          </div>

          {/* Features */}
          <div className="px-6 py-16 sm:px-10 lg:px-16 lg:pl-10 lg:py-24">
            <Reveal delay={100}>
              <BrandFeatures />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
