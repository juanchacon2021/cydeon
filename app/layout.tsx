import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { CookieConsent } from "@/components/cookie-consent";
import "./globals.css";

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
  title: "CYDEON | Born to Leave a Legacy",
  description:
    "The legend is not created, it's remembered. Discover CYDEON's exclusive limited edition collection.",
  openGraph: {
    title: "CYDEON | Born to Leave a Legacy",
    description:
      "The legend is not created, it's remembered. Discover CYDEON's exclusive limited edition collection.",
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
      lang="en"
      className={`${cormorant.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-black text-cream">
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
