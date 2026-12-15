"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { resendVerification, type VerifyState } from "@/lib/actions";

const inputClass =
  "h-12 w-full border border-goldline bg-black px-4 text-sm text-cream placeholder:text-gray-soft focus:border-gold focus:outline-none";
const labelClass =
  "mb-1.5 block text-[11px] uppercase tracking-[0.14em] text-gold-soft";

export function VerifyEmailForm() {
  const [state, formAction, pending] = useActionState<VerifyState, FormData>(
    resendVerification,
    {},
  );

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-sm flex-col justify-center px-6 py-16">
      <p className="text-[11px] uppercase tracking-[0.3em] text-gold-soft">
        CYDEON
      </p>
      <h1 className="mt-3 font-serif text-4xl font-medium text-cream">
        Verifica tu correo
      </h1>
      <p className="mt-3 text-sm leading-6 text-gray">
        Tu correo debe estar verificado antes de reservar tu pieza. Ingresa la
        dirección que utilizaste para crear tu cuenta y te enviaremos un nuevo
        enlace de verificación.
      </p>

      <form action={formAction} className="mt-8 space-y-4">
        <div>
          <label htmlFor="email" className={labelClass}>
            Correo electrónico
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="tucorreo@ejemplo.com"
            className={inputClass}
          />
        </div>

        {state?.status === "error" && (
          <p role="alert" className="text-sm text-red-300">
            {state.message}
          </p>
        )}

        {state?.status === "success" && (
          <p
            role="status"
            className="border border-goldhair bg-gold/5 px-4 py-3 text-sm text-gold-light"
          >
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="btn btn-solid h-12 w-full justify-center px-6 text-[12px]"
        >
          {pending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            "Reenviar correo de verificación"
          )}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-gray">
        ¿Ya verificaste tu correo?{" "}
        <Link href="/login" className="text-gold-light hover:underline">
          Iniciar sesión
        </Link>
      </p>
    </div>
  );
}
