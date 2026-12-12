import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { withSession, syncUserRole } from "@/lib/users";
import { AdminDashboard } from "@/components/admin-dashboard";

export const metadata: Metadata = {
  title: "Admin — CYDEON",
  robots: { index: false, follow: false },
};

function AdminFallback() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6">
      <p className="font-serif text-lg tracking-[0.2em] text-gray">Cargando…</p>
    </div>
  );
}

function Forbidden() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="font-serif text-6xl font-medium text-gold-metal">403</p>
      <h1 className="mt-4 font-serif text-2xl font-medium tracking-wide text-cream">
        Acceso denegado
      </h1>
      <p className="mt-3 text-sm text-gray">
        No tienes permiso para ver esta página.
      </p>
      <Link
        href="/"
        className="btn btn-ghost mt-8 h-11 w-[180px] justify-center px-6 text-[11px]"
      >
        Volver a CYDEON
      </Link>
    </div>
  );
}

async function AdminGate() {
  return withSession(async (user) => {
    if (!user) redirect("/login?next=/admin");

    // Keep the stored role in sync with ADMIN_EMAILS (source of truth).
    await syncUserRole(user.id, user.email);

    if (user.role !== "admin") return <Forbidden />;
    return <AdminDashboard />;
  });
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminFallback />}>
      <AdminGate />
    </Suspense>
  );
}
