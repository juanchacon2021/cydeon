"use client";

import { useState } from "react";
import { Menu, ShoppingBag, X } from "lucide-react";
import { PhoenixLogo } from "./phoenix-logo";

const NAV = [
  { label: "HOME", href: "#home", active: true },
  { label: "OUR STORY", href: "#our-story", active: false },
  { label: "LEGACY", href: "#legacy", active: false },
  { label: "COLLECTION", href: "#legacy", active: false },
  { label: "ACCESS", href: "#access", active: false },
  { label: "CONTACT", href: "#contact", active: false },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-goldhair bg-black/95 backdrop-blur-sm">
      <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-6 px-6 sm:px-10 lg:px-16">
        {/* Logo */}
        <a href="#home" aria-label="CYDEON — home" className="shrink-0">
          <PhoenixLogo width={64} height={64} priority />
        </a>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-8 lg:flex xl:gap-9">
          {NAV.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className={`group relative text-[10.5px] tracking-[0.11em] transition-colors duration-200 ${
                item.active ? "text-gold-light" : "text-mist hover:text-gold-light"
              }`}
            >
              {item.label}
              <span
                className={`absolute -bottom-2 left-0 h-px w-full bg-gold transition-transform duration-300 ${
                  item.active
                    ? "scale-x-100"
                    : "origin-left scale-x-0 group-hover:scale-x-100"
                }`}
              />
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-4 sm:gap-5">
          <a
            href="#access"
            className="btn btn-ghost hidden h-9 px-5 text-[10px] md:inline-flex"
          >
            Join the Legacy
          </a>

          <button
            type="button"
            aria-label="Shopping bag"
            className="flex items-center gap-1.5 text-gold-soft transition-colors hover:text-gold-light"
          >
            <ShoppingBag size={19} strokeWidth={1.4} />
            <span className="text-xs tabular-nums">0</span>
          </button>

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setOpen((v) => !v)}
            className="text-gold-soft transition-colors hover:text-gold-light lg:hidden"
          >
            {open ? <X size={22} strokeWidth={1.4} /> : <Menu size={22} strokeWidth={1.4} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <nav className="border-t border-goldhair bg-black px-6 py-6 lg:hidden">
          <div className="flex flex-col gap-5">
            {NAV.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`text-sm tracking-[0.12em] ${
                  item.active ? "text-gold-light" : "text-mist"
                }`}
              >
                {item.label}
              </a>
            ))}
            <a
              href="#access"
              onClick={() => setOpen(false)}
              className="btn btn-ghost h-10 justify-center px-5 text-[11px]"
            >
              Join the Legacy
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
