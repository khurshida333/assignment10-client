import { describe, expect, it } from "vitest";
import { formatBdt, formatDiscountPercent } from "../lib/currency.js";

describe("currency formatting", () => {
  it("formats integer poisha as BDT without floating-point arithmetic", () => {
    expect(formatBdt(0)).toBe("৳0.00");
    expect(formatBdt(5)).toBe("৳0.05");
    expect(formatBdt(12550)).toBe("৳125.50");
    expect(formatBdt(16400)).toBe("৳164.00");
  });

  it("rejects invalid poisha values", () => {
    expect(formatBdt(-1)).toBeNull();
    expect(formatBdt(12.5)).toBeNull();
    expect(formatBdt("12550")).toBeNull();
    expect(formatBdt(Number.MAX_SAFE_INTEGER + 1)).toBeNull();
  });

  it("formats positive discount percentages to one decimal", () => {
    expect(formatDiscountPercent(20)).toBe("20.0% off");
    expect(formatDiscountPercent(8.9)).toBe("8.9% off");
    expect(formatDiscountPercent(0)).toBeNull();
    expect(formatDiscountPercent(null)).toBeNull();
  });
});
