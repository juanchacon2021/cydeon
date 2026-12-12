"use client";

import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { subscribe, type SubscribeState } from "@/lib/actions";

export function Newsletter() {
  const [state, formAction, pending] = useActionState<SubscribeState, FormData>(
    subscribe,
    {},
  );
  const success = state?.status === "success";

  return (
    <section id="access" className="border-t border-goldhair bg-black">
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-6 py-16 sm:px-10 lg:grid-cols-3 lg:gap-12 lg:px-16">
        {/* Left — message */}
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-gold-soft">
            Sé parte de algo
          </p>
          <p className="mt-2 font-serif text-3xl font-medium text-gold-metal sm:text-4xl">
            Bigger
          </p>
        </div>

        {/* Center — description */}
        <p className="max-w-sm text-[13px] leading-relaxed text-gray">
          Únete a la lista exclusiva y sé el primero en saber cuando la edición
          regrese (si alguna vez lo hace).
        </p>

        {/* Right — form */}
        <div className="lg:justify-self-end">
          {success ? (
            <p
              className="font-serif text-lg tracking-wide text-gold-light"
              role="status"
            >
              {state.message}
            </p>
          ) : (
            <form action={formAction} className="flex flex-col gap-3">
              <div className="flex w-full max-w-[320px]">
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="Tu correo"
                  aria-label="Correo electrónico"
                  className="h-11 w-full border border-goldline bg-black px-4 text-sm text-gray placeholder:text-gray-soft focus:border-gold focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={pending}
                  className="btn btn-solid h-11 w-[92px] shrink-0 justify-center gap-2 px-0 text-[11px]"
                >
                  {pending ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <>
                      Unirme
                      <ArrowRight size={14} strokeWidth={1.5} />
                    </>
                  )}
                </button>
              </div>
              {state?.status === "error" && (
                <p className="text-xs text-gold-soft" role="alert">
                  {state.message}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
