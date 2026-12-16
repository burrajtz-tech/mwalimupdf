import { describe, expect, it } from "vitest";
import fixture from "./fixtures/physics-weekly-sample.json";
import {
  parseWeeklyWorkbook,
  templateSheets,
  contentSheets,
  periodText,
  detectLanguage,
  type SheetCells,
} from "@/lib/weekly-workbook";
import { buildLessons, endTime, validateTimetable, type Item } from "@/lib/schedule";
const classes = ["One", "Two", "Three", "Four"].map((n, i) => ({
  id: `class-${i}`,
  name: `Form ${n}`,
}));
const parse = (sheets: SheetCells = fixture) => parseWeeklyWorkbook(sheets, "Physics", classes);
const terms = [
  { name: "T1", period_type: "teaching", start_date: "2026-01-12", end_date: "2026-01-16" },
];
describe("registered class workbooks", () => {
  it("creates only registered class worksheets plus START.HERE", () =>
    expect(
      Object.keys(templateSheets({ name: "Physics", code: "PHY" }, classes.slice(0, 2), [])),
    ).toEqual(["START.HERE", "FORM I", "FORM II"]));
  it("reads all four Physics classes and INFO period counts 3/3/4/4", () => {
    const r = parse();
    expect(r.errors).toEqual([]);
    expect(r.classes.map((c) => c.periods_per_week)).toEqual([3, 3, 4, 4]);
    expect(r.classes.map((c) => c.period_minutes)).toEqual([40, 40, 40, 40]);
  });
  it("also accepts START.HERE settings", () => {
    const { INFO, ...sheets } = fixture;
    expect(parse({ ...sheets, "START.HERE": INFO }).errors).toEqual([]);
  });
  it("rejects an unregistered class worksheet", () =>
    expect(
      parseWeeklyWorkbook(fixture, "Physics", classes.slice(0, 3)).errors.some((e) =>
        e.includes("FORM IV"),
      ),
    ).toBe(true));
  it("keeps existing content for blank worksheets", () => {
    const r = parse({ ...fixture, "FORM I": [fixture["FORM I"][0] ?? []] });
    expect(r.classes).toHaveLength(3);
    expect(r.warnings.some((w) => w.includes("existing content is kept"))).toBe(true);
  });
  it("rejects wrong subject before publishing", () =>
    expect(
      parseWeeklyWorkbook(fixture, "Biology", classes).errors.some((e) =>
        e.includes("not Biology"),
      ),
    ).toBe(true));
  it("separates duplicated Scheme and Lesson Plan headers by position", () => {
    const sheets = structuredClone(fixture);
    const row = sheets["FORM I"][1];
    if (!row) throw new Error("Missing fixture");
    row[0] = "Scheme competence";
    row[9] = "Lesson competence";
    const r = parse(sheets).classes[0]?.rows[0];
    expect(r?.main_competence).toBe("Scheme competence");
    expect(r?.document_data.lesson_main).toBe("Lesson competence");
  });
  it("detects Swahili content independent of subject name", () =>
    expect(detectLanguage("Wanafunzi wajadili shughuli za ujifunzaji na umahiri mahsusi")).toBe(
      "sw",
    ));
  it("lets workbook language explicitly choose Kiswahili", () => {
    const sheets = structuredClone(fixture);
    sheets.INFO.splice(7, 0, ["Document Language", "sw"]);
    expect(parse(sheets).classes.map((c) => c.language)).toEqual(["sw", "sw", "sw", "sw"]);
  });
});
describe("period specific lessons", () => {
  it("extracts P2 only, not every activity in the week", () =>
    expect(periodText("P1: First activity\nP2. Second activity\nP3: Third activity", 2)).toBe(
      "Second activity",
    ));
  it("uses uploaded 5/20/10/5 stage minutes instead of fallback", () => {
    const c = parse().classes[0];
    if (!c) throw new Error("Missing class");
    const rows = c.rows.map((r, i) => ({ ...r, id: String(i) }));
    const lessons = buildLessons(rows, terms, 3, 40, [
      { day: 1, start: "08:00", periods: 1 },
      { day: 1, start: "11:20", periods: 1 },
      { day: 3, start: "09:00", periods: 1 },
    ]);
    expect(lessons).toHaveLength(3);
    expect(lessons[0]?.stages.map((s) => s.minutes)).toEqual([5, 20, 10, 5]);
    expect(lessons[0]?.stageContent?.[0]?.teach).toContain("meaning and branches");
    expect(lessons[2]?.item.specific_activities[0]).toContain("Links to other disciplines");
  });
  it("calculates single and double ending times", () => {
    expect(endTime("08:00", 40)).toBe("08:40");
    expect(endTime("11:20", 80)).toBe("12:40");
  });
  it("requires a start for checked teaching days", () =>
    expect(validateTimetable([{ day: 1, start: "", periods: 1 }], 1, 40)).toContain(
      "Each checked day needs a valid starting time for every lesson.",
    ));
  it("requires timetable periods to match workbook weekly count", () =>
    expect(validateTimetable([{ day: 1, start: "08:00", periods: 1 }], 3, 40)).toContain(
      "Your timetable must total 3 periods per week.",
    ));
  it("allows multiple nonoverlapping starts on the same day", () =>
    expect(
      validateTimetable(
        [
          { day: 1, start: "08:00", periods: 1 },
          { day: 1, start: "11:20", periods: 1 },
        ],
        2,
        40,
      ),
    ).toEqual([]));
  it("rejects overlapping starting times", () =>
    expect(
      validateTimetable(
        [
          { day: 1, start: "08:00", periods: 2 },
          { day: 1, start: "08:40", periods: 1 },
        ],
        3,
        40,
      ),
    ).toContain("Lesson times on the same day must not overlap."));
  it("leaves optional timetable empty by default", () =>
    expect(validateTimetable([], 3, 40)).toEqual([]));
});
describe("content download", () => {
  it("round-trips published rows back into an uploadable workbook", () => {
    const r = parse();
    const items = r.classes.flatMap((c) =>
      c.rows.map((row) => ({ ...row, class_id: c.class_id, language: c.language })),
    );
    const cfg = r.classes.map((c) => ({
      class_id: c.class_id,
      periods_per_week: c.periods_per_week,
      period_minutes: c.period_minutes,
    }));
    const again = parse(contentSheets({ name: "Physics", code: "PHY" }, classes, cfg, items));
    expect(again.errors).toEqual([]);
    expect(again.classes.map((c) => c.rows.length)).toEqual(r.classes.map((c) => c.rows.length));
    expect(again.classes[0]?.rows[0]?.document_data.periods).toEqual(
      r.classes[0]?.rows[0]?.document_data.periods,
    );
  });
});

it("exports topics from the original seed data as complete teaching weeks", () => {
  const item = {
    class_id: "class-0",
    sequence_order: 1,
    main_competence: "Measurement",
    specific_competence: "Measure distance",
    main_activity: "Length",
    periods: 12,
    specific_activities: ["Read a ruler", "Compare lengths"],
    reference: "Sample",
    resources: "Ruler",
    methods: "Practice",
    assessment: "Observation",
    language: "en",
    document_data: {},
  };
  const sheets = contentSheets({ name: "Physics", code: "PHY" }, classes.slice(0, 1), [], [item]);
  const imported = parse(sheets);
  expect(imported.errors).toEqual([]);
  expect(imported.classes[0]?.rows).toHaveLength(3);
  expect(imported.classes[0]?.rows.reduce((n, row) => n + row.periods, 0)).toBe(12);
});

it("accepts standardized SOW/LP headers and reads the period timing without an objective column", () => {
  const sheet = fixture["FORM I"].map((row, i) =>
    row
      .filter((_, j) => j !== 15)
      .map((cell, j) => (i === 0 ? (j < 9 ? "SOW " : j < 16 ? "LP " : "") + cell : cell)),
  );
  const result = parse({ INFO: fixture.INFO, "FORM I": sheet, "DARASA LA NNE": [sheet[0]!] });
  expect(result.errors).toEqual([]);
  const periods = result.classes[0]!.rows[0]!.document_data.periods;
  expect(periods[0]!.stages[0]!.teach).toContain("meaning and branches");
  expect(periods[0]!.stages.map((s) => s.minutes)).toEqual([5, 20, 10, 5]);
});
