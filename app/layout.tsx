import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { CookieConsent } from "@/components/cookie-consent";
import "./globals.css";
import { IdleLogout } from "@/components/idle-logout";
import { siteMetadata } from "@/lib/seo";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://cydeon.vercel.app"),
  title: "CYDEON | Nacido para dejar un legado",
  description:
    "La leyenda no se crea, se recuerda. Descubre la colección exclusiva de edición limitada de CYDEON.",
  openGraph: {
    title: "CYDEON | Nacido para dejar un legado",
    description:
      "La leyenda no se crea, se recuerda. Descubre la colección exclusiva de edición limitada de CYDEON.",
    type: "website",
    images: [{ url: "/images/cydeon-hero-bg.jpg" }],
  },
  icons: {
    icon: "/images/cydeon-logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      className={`${cormorant.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-black text-cream">
        {children}
        <IdleLogout />
        <CookieConsent />
      </body>
    </html>
  );
}
