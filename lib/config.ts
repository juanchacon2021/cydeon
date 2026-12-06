// CYDEON — product configuration (single source of truth).

export const PRODUCT = {
  id: "phoenix-gold",
  name: "Phoenix Gold",
  edition: "Founder Edition",
  // Launch price is TBD per the brief ("USD está en veremos"). Set the final
  // price here — it is used across the store and checkout.
  priceUsd: 249,
  totalUnits: 100,
  maxPerOrder: 3,
} as const;

export const PRODUCT_SPECS: string[] = [
  "Premium Twill — 100% cotton",
  "High-density 3D embroidery",
  "Metallic gold thread",
  "Premium metal plaque",
  "Engraved metal closure",
  "Structured visor",
  "Custom CYDEON interior",
  "Luxury finishes",
];

export const BOX_INCLUDES: string[] = [
  "Premium CYDEON box",
  "Protective dust bag",
  "Certificate of authenticity",
  "Exclusive number (001/100 – 100/100)",
  "Founder Edition card",
];
