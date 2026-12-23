import type { Metadata } from "next";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const SITE_TITLE = "CYDEON | Gorras de edición limitada en Venezuela y EE. UU."; // 58 caracteres
export const SITE_DESCRIPTION =
  "Phoenix Gold Founder Edition: solo 100 gorras numeradas. Tarjeta en EE. UU.; pago móvil, transferencia y Zelle en Venezuela."; // 124 caracteres

// Súbele el número cada vez que cambies public/og-image.jpg: WhatsApp guarda la imagen vieja.
const IMAGE = "/og-image.jpg?v=1";

/**
 * Etiquetas de vista previa para compartir en WhatsApp, Facebook, X, etc.
 * "./" hace que og:url y canonical sean la dirección de cada página.
 */
export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    siteName: "CYDEON",
    locale: "es_LA",
    url: "./",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: IMAGE, width: 1200, height: 630, alt: "CYDEON: 100 gorras de edición limitada" }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [IMAGE],
  },
};
