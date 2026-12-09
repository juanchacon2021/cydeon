import { describe, it, expect } from "vitest";
import { sanitizeText, isValidEmail } from "@/lib/validate";

describe("validate", () => {
  it("sanitizeText trims and caps length", () => {
    expect(sanitizeText("  hello  ", 10)).toBe("hello");
    expect(sanitizeText("abcdefghijklmnop", 5)).toBe("abcde");
  });

  it("sanitizeText strips control characters", () => {
    expect(sanitizeText("a\u0000b\u0007c\nd", 10)).toBe("abcd");
  });

  it("isValidEmail accepts valid addresses", () => {
    expect(isValidEmail("a@b.co")).toBe(true);
    expect(isValidEmail("user+tag@example.com")).toBe(true);
  });

  it("isValidEmail rejects invalid addresses", () => {
    expect(isValidEmail("not-an-email")).toBe(false);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("a b@c.co")).toBe(false);
  });
});
