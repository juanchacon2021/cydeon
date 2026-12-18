import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { getBcvUsdRate, parseVenezuelanNumber } from "@/lib/location";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

const page = `
  <div id="euro" class="col"><span>EUR</span><strong> 1.005,04181727 </strong></div>
  <div id="dolar" class="col"><span>USD</span><strong> 939,91510000 </strong></div>`;

beforeEach(() => {
  delete process.env.BCV_USD_RATE;
  delete process.env.BCV_EUR_RATE;
  delete process.env.BCV_RATE_CURRENCY;
});
afterEach(() => vi.unstubAllGlobals());

describe("parseVenezuelanNumber", () => {
  it("handles thousands dots and decimal commas", () => {
    expect(parseVenezuelanNumber("1.005,04181727")).toBeCloseTo(1005.04181727);
    expect(parseVenezuelanNumber(" 939,9151 ")).toBeCloseTo(939.9151);
  });
  it("rejects garbage and zero", () => {
    expect(parseVenezuelanNumber("abc")).toBeNull();
    expect(parseVenezuelanNumber("0,00")).toBeNull();
  });
});

describe("getBcvUsdRate", () => {
  it("reads the dollar rate by default", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(page)));
    expect(await getBcvUsdRate()).toBeCloseTo(939.9151);
  });

  it("reads the euro rate when BCV_RATE_CURRENCY=eur", async () => {
    process.env.BCV_RATE_CURRENCY = "eur";
    vi.stubGlobal("fetch", vi.fn(async () => new Response(page)));
    expect(await getBcvUsdRate()).toBeCloseTo(1005.04181727);
  });

  it("prefers a manual override for the chosen currency", async () => {
    process.env.BCV_RATE_CURRENCY = "eur";
    process.env.BCV_EUR_RATE = "1100";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await getBcvUsdRate()).toBe(1100);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns null when the site fails or the page changes", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    expect(await getBcvUsdRate()).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html></html>")));
    expect(await getBcvUsdRate()).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    expect(await getBcvUsdRate()).toBeNull();
    quiet.mockRestore();
  });
});
