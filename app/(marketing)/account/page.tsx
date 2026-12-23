import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { withSession } from "@/lib/users";
import { getOrdersByUser } from "@/lib/orders";
import { AccountView } from "@/components/account-view";

export const metadata: Metadata = {
  title: "Mi cuenta — CYDEON",
};

function AccountFallback() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6">
      <p className="font-serif text-lg tracking-[0.2em] text-gray">Cargando…</p>
    </div>
  );
}

async function AccountContent() {
  return withSession(async (user) => {
    if (!user) redirect("/login?next=/account");
    const orders = await getOrdersByUser(user.id);
    return <AccountView user={{ name: user.name, email: user.email }} orders={orders} />;
  });
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountFallback />}>
      <AccountContent />
    </Suspense>
  );
}
