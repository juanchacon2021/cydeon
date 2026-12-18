import { headers } from "next/headers";

export type CustomerRegion = "VE" | "US";

export async function getClientCountry(): Promise<string> {
  const testCountry = process.env.CYDEON_TEST_COUNTRY?.trim().toUpperCase();
  if (testCountry === "VE" || testCountry === "US") return testCountry;

  const incomingHeaders = await headers();
  return (
    incomingHeaders.get("x-vercel-ip-country") ||
    incomingHeaders.get("cf-ipcountry") ||
    incomingHeaders.get("x-country") ||
    "US"
  ).toUpperCase();
}

export async function getCustomerRegion(): Promise<CustomerRegion> {
  const country = await getClientCountry();
  return country === "VE" ? "VE" : "US";
}

export type BcvCurrency = "usd" | "eur";

/** Which BCV rate is applied to the USD price. Set BCV_RATE_CURRENCY=eur to charge at the euro rate. */
export function getBcvCurrency(): BcvCurrency {
  return process.env.BCV_RATE_CURRENCY?.trim().toLowerCase() === "eur" ? "eur" : "usd";
}

/** Venezuelan notation: "1.005,04181727" -> 1005.04181727. */
export function parseVenezuelanNumber(raw: string): number | null {
  const cleaned = raw.replace(/\s|&nbsp;/gi, "");
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  const value = Number(normalized);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function describeError(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";
  const code = (error.cause as { code?: string } | undefined)?.code;
  return code ? `${error.name}: ${code}` : `${error.name}: ${error.message}`;
}

/**
 * Bs-per-unit rate used to charge Venezuelan customers (USD or EUR, see
 * getBcvCurrency). The name is kept for compatibility. Returns null when no
 * trustworthy rate is available: a stale or guessed rate must never be charged.
 */
export async function getBcvUsdRate(): Promise<number | null> {
  const currency = getBcvCurrency();

  const configured = Number(
    currency === "eur" ? process.env.BCV_EUR_RATE : process.env.BCV_USD_RATE,
  );
  if (Number.isFinite(configured) && configured > 0) return configured;

  try {
    const response = await fetch("https://www.bcv.org.ve", {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; CYDEON-Store/1.0)",
        Accept: "text/html",
      },
    });
    if (!response.ok) {
      console.error("[bcv] request failed", response.status);
      return null;
    }

    const html = await response.text();
    const id = currency === "eur" ? "euro" : "dolar";
    const match = html.match(
      new RegExp(`id=["']${id}["'][\\s\\S]*?<strong[^>]*>([\\d.,\\s]+)<\\/strong>`, "i"),
    );
    if (!match) {
      console.error("[bcv] rate not found in page", id);
      return null;
    }
    return parseVenezuelanNumber(match[1]);
  } catch (error) {
    console.error("[bcv] fetch error", describeError(error));
    return null;
  }
}
