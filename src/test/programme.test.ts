import { describe, expect, it } from "vitest";
import { makeProgramme } from "@/lib/programme";
import { endsInOctober, validOrientation } from "@/lib/programme-rules";
import { SYLLABUS_HEADERS, parseWeeklyWorkbook } from "@/lib/weekly-workbook";
import { type Item, type Term } from "@/lib/schedule";

const item = (id: string, periods: number): Item => ({
  id,
  periods,
  sequence_order: 1,
  main_competence: "Observe",
  specific_competence: "Interpret a map",
  main_activity: "Identify " + id,
  specific_activities: [],
  resources: "Map",
  reference: "TIE",
  methods: "Fieldwork",
  assessment: "Locate two features",
  document_data: { version: 4, syllabus: { page: "15" } },
});
const terms: Term[] = [
  { name: "School", period_type: "teaching", start_date: "2027-01-11", end_date: "2027-12-03" },
  { name: "Mid-term", period_type: "break", start_date: "2027-01-18", end_date: "2027-01-24" },
  { name: "Holiday", period_type: "holiday", start_date: "2027-01-25", end_date: "2027-01-25" },
  { name: "Holiday", period_type: "holiday", start_date: "2027-10-14", end_date: "2027-10-14" },
];
const input = {
  year: 2027,
  subject: "Geography",
  klass: "Form One",
  items: [item("lake", 80), item("river", 56)],
  terms,
  periodsPerWeek: 2,
  minutes: 40,
};
describe("Form One orientation", () => {
  it("rejects invalid weeks and class combinations", () => {
    for (const n of [-1, 0.5, 9]) expect(validOrientation("Form One", n)).toBe(false);
    for (const n of [0, 1, 8]) expect(validOrientation("Form I", n)).toBe(true);
    for (const name of ["Form Two", "Form IV", "Standard I", "Form Six"]) {
      expect(validOrientation(name, 1)).toBe(false);
      expect(makeProgramme({ ...input, klass: name, orientation: 2 }).reserved).toBe(0);
    }
  });
  it("reserves the chosen number of actual teaching weeks even with a lost meeting", () => {
    const plan = makeProgramme({
      ...input,
      orientation: 8,
      slots: [{ day: 1, start: "08:00", periods: 2 }],
    });
    expect(plan.reserved).toBe(16);
    expect(plan.rows.slice(0, 8).every((r) => r.id.startsWith("orientation-"))).toBe(true);
    expect(plan.lessons[1]?.date.toISOString().slice(0, 10)).toBe("2027-02-01");
    expect(plan.lessons[8]?.item.id).toBe("lake");
    expect(plan.lessons.at(-1)?.item.id).toBe("river");
    expect(plan.lessons[0]?.start).toBe("08:00");
  });
});
describe("Candidate deadlines", () => {
  it.each([
    "Darasa la Nne",
    "Standard IV",
    "Standard Seven",
    "Darasa la Saba",
    "Form Two",
    "Form II",
    "Form Four",
    "Form IV",
  ])("ends %s by 14 October and retains all activities", (klass) => {
    const plan = makeProgramme({
      ...input,
      klass,
      slots: [{ day: 4, start: "09:30", periods: 2 }],
    });
    expect(plan.adjusted).toBe(true);
    expect(plan.lessons.at(-1)?.date.toISOString().slice(0, 10)).toBe("2027-10-07");
    expect(plan.rows.at(-1)?.endDate.toISOString().slice(0, 10)).toBe("2027-10-07");
    expect(new Set(plan.lessons.map((l) => l.item.id))).toEqual(new Set(["lake", "river"]));
  });
  it("keeps Form VI on the July–June year", () => {
    expect(endsInOctober("Form VI")).toBe(false);
    const plan = makeProgramme({
      ...input,
      advanced: true,
      klass: "Form Six",
      terms: [{ ...terms[0]!, end_date: "2028-12-31" }],
    });
    expect(plan.lessons[0]?.date.toISOString().slice(0, 10)).toBe("2027-07-05");
    expect(plan.finish).toBe("26/06/2028");
  });
  it("preserves other class calendars", () => {
    for (const name of ["Darasa la Sita", "Form Three", "Form One"])
      expect(makeProgramme({ ...input, klass: name }).finish).toBe("29/11/2027");
  });
  it("reports insufficient time instead of dropping a topic", () => {
    expect(
      makeProgramme({ ...input, terms: [{ ...terms[0]!, end_date: "2027-01-11" }], orientation: 1 })
        .shortage,
    ).toBe(true);
  });
});
describe("Syllabus workbooks", () => {
  const parse = (activity: string, planned: number) =>
    parseWeeklyWorkbook(
      {
        "START.HERE": [
          ["Subject Name", "Geography"],
          ["Class Worksheet", "Periods", "Minutes", "Language", "PDF"],
          ["FORM I", 2, 40, "en", "Geography.pdf"],
        ],
        "FORM I": [
          [...SYLLABUS_HEADERS],
          ["Observe", "Maps", "Rivers", "Diagram", "Check", "Map", 5, 3, "12"],
          ["", "", activity, "", "", "", "", planned, "13"],
        ],
      },
      "Geography",
      [{ id: "a", name: "Form One" }],
    );
  it("validates the group total, duplicate activities and inherited competences", () => {
    const valid = parse("Lakes", 2);
    expect(valid.errors).toEqual([]);
    expect(valid.classes[0]?.rows[1]?.specific_competence).toBe("Maps");
    expect(parse("Rivers", 2).errors.join()).toMatch(/duplicate/);
    expect(parse("Lakes", 4).errors.join()).toMatch(/add up/);
  });
});
