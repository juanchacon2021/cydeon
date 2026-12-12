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

export async function getBcvUsdRate(): Promise<number | null> {
  const configuredRate = Number(process.env.BCV_USD_RATE);
  if (Number.isFinite(configuredRate) && configuredRate > 0) return configuredRate;

  try {
    const response = await fetch("https://www.bcv.org.ve", {
      next: { revalidate: 3600 },
      headers: { "User-Agent": "CYDEON-Store/1.0" },
    });
    if (!response.ok) return null;

    const html = await response.text();
    const dolarMatch = html.match(/id=["']dolar["'][\s\S]*?<strong[^>]*>([\d.,]+)<\/strong>/i);
    if (!dolarMatch) return null;

    const normalized = dolarMatch[1].replace(/\./g, "").replace(",", ".");
    const rate = Number(normalized);
    return Number.isFinite(rate) && rate > 0 ? rate : null;
  } catch {
    return null;
  }
}
