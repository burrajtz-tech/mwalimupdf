import { describe, expect, it } from "vitest";
import { arrangeGroups, groupTopics, yearLabel, yearRange } from "@/lib/academic-year";

describe("academic year", () => {
  it("A-Level uses July to June 2026/27", () => {
    expect(yearLabel(2026, "A-Level")).toBe("2026/27");
    expect(yearRange(2026, "A-Level")).toEqual({ from: "2026-07-01", to: "2027-06-30" });
  });
  it("O-Level uses the calendar year", () => {
    expect(yearLabel(2026, "O-Level")).toBe("2026");
    expect(yearRange(2026, "Primary")).toEqual({ from: "2026-01-01", to: "2026-12-31" });
  });
});
describe("topic groups", () => {
  const items = [
    { id: "a", main_activity: "1. Measurement" },
    { id: "b", main_activity: "Forces" },
    { id: "c", main_activity: "measurement" },
  ];
  it("merges similar topics into one group", () => {
    expect(groupTopics(items).map((g) => g.map((x) => x.id))).toEqual([["a", "c"], ["b"]]);
  });
  it("orders picked groups first, keeping each group together", () => {
    expect(arrangeGroups(groupTopics(items), [1])).toEqual(["b", "a", "c"]);
  });
});
