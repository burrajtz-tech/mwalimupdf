import { describe, it, expect } from "vitest";
import { normalizeMethods, ussdHref, DEFAULT_PAYMENT_METHODS } from "@/lib/payment-methods";
describe("payment methods", () => {
  it("encodes # in the dial link", () => expect(ussdHref("*150*00#")).toBe("tel:*150*00%23"));
  it("falls back to defaults when nothing saved", () =>
    expect(normalizeMethods([])).toBe(DEFAULT_PAYMENT_METHODS));
  it("keeps admin-edited methods", () =>
    expect(normalizeMethods([{ name: "X", ussd: "*1#", steps: ["a"] }])[0]!.ussd).toBe("*1#"));
});
