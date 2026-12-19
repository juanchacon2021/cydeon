import { headers } from "next/headers";
import { fetchHtml, loadExtraCa } from "./bcv-fetch";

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
  const code = (error as { code?: string }).code ?? (error.cause as { code?: string } | undefined)?.code;
  return code ? `${error.name}: ${code}` : `${error.name}: ${error.message}`;
}

const CACHE_MS = 60 * 60 * 1000;
const cache = new Map<BcvCurrency, { rate: number; at: number }>();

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

  const cached = cache.get(currency);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.rate;

  try {
    const { status, body } = await fetchHtml("https://www.bcv.org.ve");
    if (status !== 200) {
      console.error("[bcv] request failed", status);
      return null;
    }

    const id = currency === "eur" ? "euro" : "dolar";
    const match = body.match(
      new RegExp(`id=["']${id}["'][\\s\\S]*?<strong[^>]*>([\\d.,\\s]+)<\\/strong>`, "i"),
    );
    if (!match) {
      console.error("[bcv] rate not found in page", id);
      return null;
    }

    const rate = parseVenezuelanNumber(match[1]);
    if (rate) cache.set(currency, { rate, at: Date.now() });
    return rate;
  } catch (error) {
    const reason = describeError(error);
    console.error("[bcv] fetch error", reason);
    if (reason.includes("UNABLE_TO_VERIFY") && loadExtraCa().length === 0) {
      console.error("[bcv] missing certs/bcv-intermediate.pem (intermediate certificate)");
    }
    return null;
  }
}
