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
    const [userId, signature] = token.split(".");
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
    const [userId] = token.split(".");
    const forged = `${userId}.${"0".repeat(64)}`;
    cookiesMock.mockResolvedValue({ get: () => ({ value: forged }) });
    await expect(getSessionUserId()).resolves.toBeNull();
  });

  it("rejects a cookie signed for a different user id", async () => {
    const token = createSessionToken("user-123");
    const signature = token.split(".")[1];
    const forged = `user-999.${signature}`;
    cookiesMock.mockResolvedValue({ get: () => ({ value: forged }) });
    await expect(getSessionUserId()).resolves.toBeNull();
  });

  it("creates and verifies OAuth state", () => {
    const state = createOAuthState();
    expect(verifyOAuthState(state)).toBe(true);
  });

  it("rejects invalid or tampered OAuth state", () => {
    expect(verifyOAuthState("garbage")).toBe(false);
    expect(verifyOAuthState("no-signature")).toBe(false);

    const [value] = createOAuthState().split(".");
    expect(verifyOAuthState(`${value}.${"0".repeat(64)}`)).toBe(false);
  });
});
