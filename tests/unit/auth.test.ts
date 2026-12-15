import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  SESSION_COOKIE,
  createSessionToken,
  getSessionUserId,
  createOAuthState,
  verifyOAuthState,
} from "@/lib/auth";

// Mock next/headers so auth helpers can be tested outside a request scope.
const cookiesMock = vi.fn();
vi.mock("next/headers", () => ({
  cookies: (...args: unknown[]) => cookiesMock(...args),
}));

describe("auth", () => {
  beforeEach(() => {
    cookiesMock.mockReset();
  });

  it("creates a signed session token", () => {
    const token = createSessionToken("user-123");
    const [userId, , signature] = token.split(".");
    expect(userId).toBe("user-123");
    expect(signature).toHaveLength(64); // sha256 hex
  });

  it("returns null when no session cookie is present", async () => {
    cookiesMock.mockResolvedValue({ get: () => undefined });
    await expect(getSessionUserId()).resolves.toBeNull();
  });

  it("returns the user id for a valid signed cookie", async () => {
    const token = createSessionToken("user-123");
    cookiesMock.mockResolvedValue({
      get: (name: string) =>
        name === SESSION_COOKIE ? { value: token } : undefined,
    });
    await expect(getSessionUserId()).resolves.toBe("user-123");
  });

  it("rejects a tampered session cookie", async () => {
    const token = createSessionToken("user-123");
    const [userId, expiresAt] = token.split(".");
    const forged = `${userId}.${expiresAt}.${"0".repeat(64)}`;
    cookiesMock.mockResolvedValue({ get: () => ({ value: forged }) });
    await expect(getSessionUserId()).resolves.toBeNull();
  });

  it("rejects a cookie signed for a different user id", async () => {
    const token = createSessionToken("user-123");
    const [, expiresAt, signature] = token.split(".");
    const forged = `user-999.${expiresAt}.${signature}`;
    cookiesMock.mockResolvedValue({ get: () => ({ value: forged }) });
    await expect(getSessionUserId()).resolves.toBeNull();
  });

  it("rejects an expired session cookie", async () => {
    vi.useFakeTimers();
    const token = createSessionToken("user-123");
    vi.advanceTimersByTime(8 * 24 * 60 * 60 * 1000);
    cookiesMock.mockResolvedValue({ get: () => ({ value: token }) });
    await expect(getSessionUserId()).resolves.toBeNull();
    vi.useRealTimers();
  });

  it("accepts an OAuth state that matches the cookie", () => {
    const state = createOAuthState();
    expect(verifyOAuthState(state, state)).toBe(true);
  });

  it("rejects a missing or different OAuth state cookie", () => {
    const state = createOAuthState();
    expect(verifyOAuthState(state, undefined)).toBe(false);
    expect(verifyOAuthState(state, createOAuthState())).toBe(false);
    expect(verifyOAuthState("garbage", state)).toBe(false);
  });
});
