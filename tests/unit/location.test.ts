import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { getBcvUsdRate, parseVenezuelanNumber } from "@/lib/location";
// The rate cache lives in the module, so each test loads a fresh copy.

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
const fetchHtmlMock = vi.fn();
vi.mock("@/lib/bcv-fetch", () => ({
  fetchHtml: (...args: unknown[]) => fetchHtmlMock(...args),
  loadExtraCa: () => [],
}));
const ok = (body: string) => fetchHtmlMock.mockResolvedValue({ status: 200, body });

const page = `
  <div id="euro" class="col"><span>EUR</span><strong> 1.005,04181727 </strong></div>
  <div id="dolar" class="col"><span>USD</span><strong> 939,91510000 </strong></div>`;

beforeEach(() => {
  vi.resetModules();
  fetchHtmlMock.mockReset();
  delete process.env.BCV_USD_RATE;
  delete process.env.BCV_EUR_RATE;
  delete process.env.BCV_RATE_CURRENCY;
});
afterEach(() => vi.restoreAllMocks());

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

async function freshGet() {
  vi.resetModules();
  return (await import("@/lib/location")).getBcvUsdRate;
}

describe("getBcvUsdRate", () => {
  it("reads the dollar rate by default", async () => {
    ok(page);
    expect(await (await freshGet())()).toBeCloseTo(939.9151);
  });

  it("reads the euro rate when BCV_RATE_CURRENCY=eur", async () => {
    process.env.BCV_RATE_CURRENCY = "eur";
    ok(page);
    expect(await (await freshGet())()).toBeCloseTo(1005.04181727);
  });

  it("prefers a manual override for the chosen currency", async () => {
    process.env.BCV_RATE_CURRENCY = "eur";
    process.env.BCV_EUR_RATE = "1100";
    expect(await (await freshGet())()).toBe(1100);
    expect(fetchHtmlMock).not.toHaveBeenCalled();
  });

  it("caches a good rate for an hour", async () => {
    ok(page);
    const get = await freshGet();
    await get();
    await get();
    expect(fetchHtmlMock).toHaveBeenCalledTimes(1);
  });

  it("returns null when the site fails or the page changes", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const get = await freshGet();
    fetchHtmlMock.mockResolvedValue({ status: 503, body: "" });
    expect(await get()).toBeNull();
    fetchHtmlMock.mockResolvedValue({ status: 200, body: "<html></html>" });
    expect(await get()).toBeNull();
    fetchHtmlMock.mockRejectedValue(Object.assign(new Error("x"), { code: "UNABLE_TO_VERIFY_LEAF_SIGNATURE" }));
    expect(await get()).toBeNull();
    quiet.mockRestore();
  });
});
