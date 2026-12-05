import Link from "next/link";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-black">
      <header className="border-b border-goldhair">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <p className="font-display text-lg font-bold tracking-[0.35em] text-cream">
            CYDEON <span className="text-gold-soft">· ADMIN</span>
          </p>
          <Link
            href="/"
            className="text-xs text-gray transition-colors hover:text-gold-light"
          >
            ← Back to site
          </Link>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
