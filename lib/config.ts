// CYDEON — product configuration (single source of truth).

export const PRODUCT = {
  id: "phoenix-gold",
  name: "Phoenix Gold",
  edition: "Founder Edition",
  // Launch price is TBD per the brief ("USD está en veremos"). Set the final
  // price here — it is used across the store and checkout.
  priceUsd: 49.99,
  totalUnits: 100,
  maxPerOrder: 3,
} as const;

export const PRODUCT_SPECS: string[] = [
  "Twill premium — 100% algodón",
  "Bordado 3D de alta densidad",
  "Hilo metálico dorado",
  "Placa metálica premium",
  "Cierre metálico grabado",
  "Visera estructurada",
  "Interior personalizado CYDEON",
  "Acabados de lujo",
];

export const BOX_INCLUDES: string[] = [
  "Caja premium CYDEON",
  "Bolsa protectora",
  "Certificado de autenticidad",
  "Número exclusivo (001/100 – 100/100)",
  "Tarjeta Founder Edition",
];
