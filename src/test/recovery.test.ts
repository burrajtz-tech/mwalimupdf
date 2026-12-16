import { describe, expect, it } from "vitest";
import { schoolMatches } from "@/lib/recovery";

describe("recovery school check", () => {
  it("matches the school regardless of case and spacing", () => {
    expect(schoolMatches("  mahiwa   ss ", "Mahiwa SS")).toBe(true);
  });
  it("rejects a different school", () => {
    expect(schoolMatches("Lindi SS", "Mahiwa SS")).toBe(false);
  });
  it("rejects an empty school", () => {
    expect(schoolMatches("", "")).toBe(false);
  });
});
