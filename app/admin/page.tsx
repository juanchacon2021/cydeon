import type { Metadata } from "next";
import { Suspense } from "react";
import { isAuthenticated } from "@/lib/auth";
import { AdminLogin } from "@/components/admin-login";
import { AdminDashboard } from "@/components/admin-dashboard";

export const metadata: Metadata = {
  title: "Admin — CYDEON",
  robots: { index: false, follow: false },
};

function AdminFallback() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6">
      <p className="font-serif text-lg tracking-[0.2em] text-gray">Loading…</p>
    </div>
  );
}

async function AdminGate() {
  const authed = await isAuthenticated();
  return authed ? <AdminDashboard /> : <AdminLogin />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminFallback />}>
      <AdminGate />
    </Suspense>
  );
}
