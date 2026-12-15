import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { withSession } from "@/lib/users";

async function SessionHeader() {
  const initialUser = await withSession(async (user) =>
    user ? { name: user.name, email: user.email, role: user.role } : null,
  );

  return (
    <SiteHeader
      key={
        initialUser
          ? `${initialUser.role}:${initialUser.email}:${initialUser.name}`
          : "signed-out"
      }
      initialUser={initialUser}
    />
  );
}

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense fallback={<SiteHeader loading />}>
        <SessionHeader />
      </Suspense>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
