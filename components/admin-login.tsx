"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { adminLogin, type AdminLoginState } from "@/lib/actions";

export function AdminLogin() {
  const [state, formAction, pending] = useActionState<AdminLoginState, FormData>(
    adminLogin,
    {},
  );

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-sm flex-col justify-center px-6">
      <p className="text-[11px] uppercase tracking-[0.3em] text-gold-soft">
        CYDEON
      </p>
      <h1 className="mt-3 font-serif text-3xl font-medium text-cream">
        Admin access
      </h1>

      <form action={formAction} className="mt-8 space-y-4">
        <input
          type="password"
          name="password"
          required
          autoFocus
          placeholder="Password"
          aria-label="Password"
          className="h-12 w-full border border-goldline bg-black px-4 text-sm text-cream placeholder:text-gray-soft focus:border-gold focus:outline-none"
        />

        {state?.status === "error" && (
          <p role="alert" className="text-sm text-red-300">
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="btn btn-solid h-12 w-full justify-center px-6 text-[12px]"
        >
          {pending ? <Loader2 size={16} className="animate-spin" /> : "Enter"}
        </button>
      </form>
    </div>
  );
}
