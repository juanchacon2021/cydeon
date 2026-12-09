"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_COOKIE = "cydeon_cookie_consent";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hasChoice = document.cookie
      .split("; ")
      .some((c) => c.startsWith(`${CONSENT_COOKIE}=`));
    if (!hasChoice) setVisible(true);
  }, []);

  function choose(value: "accepted" | "rejected") {
    const maxAge = 60 * 60 * 24 * 365; // 1 year
    const secure = window.location.protocol === "https:" ? "; secure" : "";
    document.cookie = `${CONSENT_COOKIE}=${value}; max-age=${maxAge}; path=/; samesite=lax${secure}`;
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-[90] border-t border-goldhair bg-black/95 px-6 py-4 backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-gray">
          We use essential cookies to keep you signed in and remember your
          preferences. Read our{" "}
          <Link href="/legal/privacy-policy" className="text-gold-light hover:underline">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/legal/cookie-policy" className="text-gold-light hover:underline">
            Cookie Policy
          </Link>
          .
        </p>
        <div className="flex shrink-0 gap-3">
          <button
            type="button"
            onClick={() => choose("rejected")}
            className="btn btn-ghost h-9 px-4 text-[11px]"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => choose("accepted")}
            className="btn btn-solid h-9 px-4 text-[11px]"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
