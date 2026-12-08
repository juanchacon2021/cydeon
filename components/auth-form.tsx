"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { login, register, type AuthState } from "@/lib/actions";

const inputClass =
  "h-12 w-full border border-goldline bg-black px-4 text-sm text-cream placeholder:text-gray-soft focus:border-gold focus:outline-none";
const labelClass =
  "mb-1.5 block text-[11px] uppercase tracking-[0.14em] text-gold-soft";

type AuthFormProps = {
  mode: "login" | "register";
};

export function AuthForm({ mode }: AuthFormProps) {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
  const error = searchParams.get("error");
  const verified = searchParams.get("verified");

  const GOOGLE_ERRORS: Record<string, string> = {
    denied:
      "Google blocked access. Add your email as a test user in the Google Cloud consent screen.",
    state: "Google sign-in could not be verified. Please try again.",
    token: "Google authorization failed. Check your Client ID and Secret.",
    profile: "Could not load your Google profile. Please try again.",
    google: "Google sign-in failed. Please try again.",
  };
  const errorMessage = error
    ? (GOOGLE_ERRORS[error] ?? GOOGLE_ERRORS.google)
    : null;

  const action = mode === "login" ? login : register;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    action,
    {},
  );

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-sm flex-col justify-center px-6 py-16">
      <p className="text-[11px] uppercase tracking-[0.3em] text-gold-soft">
        CYDEON
      </p>
      <h1 className="mt-3 font-serif text-4xl font-medium text-cream">
        {mode === "login" ? "Sign in" : "Create account"}
      </h1>

      <form action={formAction} className="mt-8 space-y-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}

        {mode === "register" && (
          <div>
            <label htmlFor="name" className={labelClass}>
              Full name
            </label>
            <input
              id="name"
              name="name"
              required
              autoComplete="name"
              placeholder="Jane Founder"
              className={inputClass}
            />
          </div>
        )}

        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder={mode === "register" ? "At least 8 characters" : ""}
            className={inputClass}
          />
        </div>

        {mode === "register" && (
          <div>
            <label htmlFor="confirm" className={labelClass}>
              Confirm password
            </label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              required
              autoComplete="new-password"
              className={inputClass}
            />
          </div>
        )}

        {state?.status === "error" && (
          <p role="alert" className="text-sm text-red-300">
            {state.message}
          </p>
        )}

        {state?.status === "success" && (
          <p role="status" className="border border-goldhair bg-gold/5 px-4 py-3 text-sm text-gold-light">
            {state.message}
          </p>
        )}

        {verified === "success" && (
          <p role="status" className="border border-goldhair bg-gold/5 px-4 py-3 text-sm text-gold-light">
            Email verified successfully. You can now sign in.
          </p>
        )}

        {verified === "invalid" && (
          <p role="alert" className="text-sm text-red-300">
            This verification link is invalid or has expired.
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="btn btn-solid h-12 w-full justify-center px-6 text-[12px]"
        >
          {pending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : mode === "login" ? (
            "Sign in"
          ) : (
            "Create account"
          )}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-goldhair" />
        <span className="text-[11px] uppercase tracking-[0.2em] text-gray-soft">
          or
        </span>
        <span className="h-px flex-1 bg-goldhair" />
      </div>

      <a
        href={next ? `/api/auth/google?next=${encodeURIComponent(next)}` : "/api/auth/google"}
        className="btn btn-ghost h-12 w-full justify-center px-6 text-[12px]"
      >
        Continue with Google
      </a>

      {errorMessage && (
        <p className="mt-3 text-center text-xs text-gold-soft" role="alert">
          {errorMessage}
        </p>
      )}

      {mode === "login" && (
        <p className="mt-4 text-center text-sm text-gray">
          Didn&apos;t get the verification email?{" "}
          <Link href="/verify-email" className="text-gold-light hover:underline">
            Resend it
          </Link>
        </p>
      )}

      <p className="mt-8 text-center text-sm text-gray">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href="/register" className="text-gold-light hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="text-gold-light hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
