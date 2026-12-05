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
