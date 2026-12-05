"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = "idle" | "loading" | "success";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = email.trim();

    if (!value) {
      setError("Please enter your email.");
      return;
    }
    if (!EMAIL_RE.test(value)) {
      setError("Please enter a valid email.");
      return;
    }

    setError(null);
    setStatus("loading");
    window.setTimeout(() => setStatus("success"), 900);
  }

  return (
    <section id="access" className="border-t border-goldhair bg-black">
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-6 py-16 sm:px-10 lg:grid-cols-3 lg:gap-12 lg:px-16">
        {/* Left — message */}
        <div>
          <p className="text-[13px] uppercase tracking-[0.24em] text-gold-soft">
            Be part of something
          </p>
          <p className="mt-2 font-serif text-4xl font-medium text-gold-metal sm:text-5xl">
            Bigger
          </p>
        </div>

        {/* Center — description */}
        <p className="max-w-sm text-[15px] leading-relaxed text-gray sm:text-base">
          Únete a la lista exclusiva y sé el primero en saber cuando la edición
          regrese (si alguna vez lo hace).
        </p>

        {/* Right — form */}
        <div className="lg:justify-self-end">
          {status === "success" ? (
            <p className="font-serif text-lg tracking-wide text-gold-light">
              Thank you for joining the legacy.
            </p>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
              <div className="flex w-full max-w-[320px]">
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Your email"
                  aria-label="Email address"
                  className="h-11 w-full border border-goldline bg-black px-4 text-base text-gray placeholder:text-gray-soft focus:border-gold focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="btn btn-solid h-11 w-[92px] shrink-0 justify-center gap-2 px-0 text-[12px]"
                >
                  {status === "loading" ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <>
                      Join
                      <ArrowRight size={14} strokeWidth={1.5} />
                    </>
                  )}
                </button>
              </div>
              {error && (
                <p className="text-xs text-gold-soft" role="alert">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
