import { describe, it, expect, beforeEach } from "vitest";
import { rateLimit, resetRateLimits } from "@/lib/rate-limit";

beforeEach(() => {
  resetRateLimits();
});

describe("rateLimit", () => {
  it("allows up to the limit then blocks", () => {
    expect(rateLimit("k", 3, 60_000).ok).toBe(true);
    expect(rateLimit("k", 3, 60_000).ok).toBe(true);
    expect(rateLimit("k", 3, 60_000).ok).toBe(true);

    const blocked = rateLimit("k", 3, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it("uses separate buckets per key", () => {
    rateLimit("a", 1, 60_000);
    expect(rateLimit("b", 1, 60_000).ok).toBe(true);
  });

  it("resets after the window elapses", async () => {
    rateLimit("k", 1, 10); // 10ms window
    expect(rateLimit("k", 1, 10).ok).toBe(false);

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(rateLimit("k", 1, 10).ok).toBe(true);
  });
});
