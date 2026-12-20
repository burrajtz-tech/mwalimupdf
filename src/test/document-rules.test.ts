import { describe, expect, it } from "vitest";
import {
  dedupeWeekly,
  schemeCellText,
  stripPeriodLabels,
  tieReference,
  withBreaks,
} from "@/lib/schedule";

describe("document rules", () => {
  it("writes repeated English entries once on a page, keeping new entries", () => {
    const seen = new Map<string, Set<string>>();
    expect(schemeCellText("P1: Charts\nP2: Charts", "resources", seen)).toBe("Charts");
    expect(schemeCellText("P1: charts.\nP2: Thermometer", "resources", seen)).toBe("Thermometer");
    expect(schemeCellText("Charts", "resources", seen)).toBe("");
  });
  it("uses the same page deduplication for Kiswahili without removing numbering or changing meaning", () => {
    const seen = new Map<string, Set<string>>();
    expect(
      schemeCellText(
        "P1: (a) Kusimulia matukio; hali timilifu\nP2: (a) Kusimulia matukio; hali timilifu",
        "activity",
        seen,
      ),
    ).toBe("(a) Kusimulia matukio; hali timilifu");
    expect(schemeCellText("(a) Kusimulia matukio; hali timilifu", "activity", seen)).toBe("");
    expect(schemeCellText("1.1 Kuendeleza mazungumzo", "competence", seen)).toBe(
      "1.1 Kuendeleza mazungumzo",
    );
    expect(schemeCellText("P1: Vitu halisi\nP2: Vitu halisi", "resources", seen)).toBe(
      "Vitu halisi",
    );
    expect(schemeCellText("Vitu   halisi.", "resources", seen)).toBe("");
  });
  it("restores active text on each new page in both languages and keeps columns independent", () => {
    for (const text of ["Group discussion", "Majadiliano ya vikundi"]) {
      const firstPage = new Map<string, Set<string>>();
      expect(schemeCellText(text, "methods", firstPage)).toBe(text);
      expect(schemeCellText(text, "methods", firstPage)).toBe("");
      expect(schemeCellText(text, "assessment", firstPage)).toBe(text);
      expect(schemeCellText(text, "methods", new Map())).toBe(text);
    }
  });
  it("removes P1/P2 labels from scheme text", () => {
    expect(stripPeriodLabels("P1: Explain heat\nP2: Measure heat")).toBe(
      "Explain heat\nMeasure heat",
    );
    expect(stripPeriodLabels("Explain heat (P1)")).toBe("Explain heat");
  });
  it("writes repeated weekly methods, resources and assessment once", () => {
    const base = {
      month: "JANUARY",
      weeks: "WEEK 2",
      methods: "Discussion",
      resources: "Charts",
      assessment: "Oral questions",
    };
    const [a, b, c] = dedupeWeekly([base, { ...base }, { ...base, weeks: "WEEK 3" }]);
    expect(a?.methods).toBe("Discussion");
    expect([b?.methods, b?.resources, b?.assessment]).toEqual(["", "", ""]);
    expect(c?.methods).toBe("Discussion");
    expect(dedupeWeekly([base, { ...base, resources: "Charts; Thermometer" }])[1]?.resources).toBe(
      "Thermometer",
    );
    expect(dedupeWeekly([{ ...base, resources: "P1: Charts\nP2: Charts" }])[0]?.resources).toBe(
      "Charts",
    );
  });
  it("never uses the syllabus as a reference", () => {
    expect(tieReference("Physics Syllabus 2023", "Physics", "Form One")).toContain("TIE");
    expect(tieReference("Physics Syllabus 2023", "Physics", "Form One")).not.toMatch(/syllabus/i);
    expect(tieReference("TIE Physics Book 1; Syllabus", "Physics", "Form One")).toBe(
      "TIE, Physics Student's Book for Form One",
    );
    expect(tieReference("Generic website", "Physics", "Form One")).toBe(
      "TIE, Physics Student's Book for Form One",
    );
  });
  it("replaces muhtasari and mihtasari with the Kiswahili student book for Darasa", () => {
    expect(
      tieReference("TET Muhtasari; Mihtasari ya Kiswahili", "Kiswahili", "Darasa la Nne", "sw"),
    ).toBe("TET, Kiswahili, Kitabu cha Mwanafunzi kwa Darasa la Nne");
  });
  it("uses Darasa instead of legacy Standard labels in primary references", () => {
    expect(tieReference("Syllabus", "Science", "Standard Four")).toBe(
      "TIE, Science Student's Book for Standard Four",
    );
  });
  it("uses Kidato in Kiswahili secondary references", () => {
    expect(tieReference("Muhtasari", "Kiswahili", "Form Two", "sw")).toBe(
      "TET, Kiswahili, Kitabu cha Mwanafunzi kwa Kidato cha Pili",
    );
  });
  it("prints multi-period competences exactly as uploaded, once, with no added verbs", () => {
    const text = "P1: 2.1 Kuchambua chimbuko la Azimio\nP2: 2.1 Kuchambua chimbuko la Azimio";
    expect(schemeCellText(text, "specific_competence", new Map())).toBe(
      "2.1 Kuchambua chimbuko la Azimio",
    );
  });
  it("creates no rows for public holidays", () => {
    const rows = [{ startDate: new Date("2026-05-04T00:00:00Z") }];
    const out = withBreaks(rows, [
      {
        name: "Workers Day",
        period_type: "holiday",
        start_date: "2026-05-01",
        end_date: "2026-05-01",
      },
      { name: "Midterm", period_type: "break", start_date: "2026-04-01", end_date: "2026-04-10" },
    ]);
    expect(out.filter((r) => "kind" in r)).toHaveLength(1);
  });
});
import { oneCell } from "@/lib/schedule";
describe("one cell repetition", () => {
  it("removes repeated sentences and lines inside a single cell", () => {
    expect(oneCell("Explain heat. Explain heat. Measure heat.")).toBe(
      "Explain heat. Measure heat.",
    );
    expect(oneCell("Kueleza joto\nkueleza   joto\nKupima joto")).toBe("Kueleza joto\nKupima joto");
    expect(oneCell("Heat — energy in transit")).toBe("Heat energy in transit");
    expect(oneCell("Joto–nishati")).toBe("Joto nishati");
    expect(oneCell("P1: 1.0 Explain heat P2: 1.0 Explain heat P3: 1.0 Explain heat")).toBe(
      "1.0 Explain heat",
    );
    expect(oneCell("Set a task. Mark it.\nSet a task. Review it.")).toBe(
      "Set a task. Mark it.\nReview it.",
    );
  });
});
