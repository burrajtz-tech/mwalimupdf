import { describe, expect, it } from "vitest";
import {
  CANDIDATE_HEADERS,
  isCandidateClass,
  legacyMinutes,
  parseWeeklyWorkbook,
} from "@/lib/weekly-workbook";

const info = [
  ["Field", "Value"],
  ["Subject Name", "Physics"],
  ["Class Worksheet", "Periods per Week", "Minutes per Period", "Language"],
  ["FORM IV", 1, 40, "en"],
];
const row = [
  "Waves",
  "Understand waves",
  "Waves",
  "Sound",
  "Explain",
  "Discuss",
  "Tuning fork",
  "TIE",
  "Questions",
  "",
  "Define sound",
  ...Array.from({ length: 15 }, (_, i) => `text ${i}`),
  "",
];

describe("candidate legacy workbook", () => {
  it("detects only Form IV and Darasa la Saba", () => {
    expect(isCandidateClass("Form IV")).toBe(true);
    expect(isCandidateClass("Darasa la Saba")).toBe(true);
    expect(isCandidateClass("Form Four")).toBe(true);
    expect(isCandidateClass("Standard Seven")).toBe(true);
    expect(isCandidateClass("Form Three")).toBe(false);
    expect(isCandidateClass("Form III")).toBe(false);
    expect(isCandidateClass("Darasa la Sita")).toBe(false);
  });
  it("splits a 40-minute period 5/15/10/5/5", () => {
    expect(legacyMinutes(40)).toEqual([5, 15, 10, 5, 5]);
    expect(legacyMinutes(80).reduce((a, b) => a + b, 0)).toBe(80);
  });
  it("parses a candidate sheet into five legacy stages", () => {
    const r = parseWeeklyWorkbook(
      { "START.HERE": info, "FORM IV": [[...CANDIDATE_HEADERS], row] },
      "Physics",
      [{ id: "f4", name: "Form Four" }],
    );
    expect(r.errors).toEqual([]);
    const data = r.classes[0]?.rows[0]?.document_data;
    expect(data?.format).toBe("legacy");
    expect(data?.periods[0]?.stages.map((s) => s.name)).toEqual([
      "Introduction",
      "New Knowledge",
      "Reinforcement",
      "Reflection",
      "Consolidation",
    ]);
  });
  it("rejects the candidate template for other classes", () => {
    const r = parseWeeklyWorkbook(
      {
        "START.HERE": [...info.slice(0, 3), ["FORM III", 1, 40, "en"]],
        "FORM III": [[...CANDIDATE_HEADERS], row],
      },
      "Physics",
      [{ id: "f3", name: "Form III" }],
    );
    expect(r.errors.join(" ")).toMatch(/only for Form IV/);
  });
});
