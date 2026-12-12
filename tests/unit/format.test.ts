import { describe, it, expect } from "vitest";
import { padNumber, formatUsd } from "@/lib/format";

describe("format", () => {
  it("pads numbers to three digits", () => {
    expect(padNumber(1)).toBe("001");
    expect(padNumber(28)).toBe("028");
    expect(padNumber(100)).toBe("100");
    expect(padNumber(1000)).toBe("1000");
  });

  it("formats USD with cents", () => {
    expect(formatUsd(49.99)).toBe("$49.99");
    expect(formatUsd(0)).toBe("$0.00");
    expect(formatUsd(12345)).toBe("$12,345.00");
  });
});
