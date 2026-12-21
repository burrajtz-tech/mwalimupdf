import { describe, expect, it } from "vitest";
import { showDocumentCover, visibleContentPages } from "@/lib/document-preview";

describe("locked document preview", () => {
  it("shows exactly two content pages when more are available", () => {
    expect(visibleContentPages([1, 2, 3, 4], true)).toEqual([1, 2]);
  });

  it("does not show the cover while locked", () => {
    expect(showDocumentCover(true)).toBe(false);
  });

  it("restores the cover and every page after unlocking", () => {
    expect(showDocumentCover(false)).toBe(true);
    expect(visibleContentPages([1, 2, 3, 4], false)).toEqual([1, 2, 3, 4]);
  });
});

import { previewInput } from "@/lib/preview.server";

const sample = {
  header: {
    teacher: "Teacher",
    school: "School",
    klass: "Form One",
    subject: "Geography",
    year: 2026,
  },
  items: Array.from({ length: 24 }, (_, i) => ({
    id: String(i),
    sequence_order: i,
    language: "sw",
    main_competence: "Maps",
    specific_competence: "Scale",
    main_activity: "Map " + i,
    specific_activities: ["Draw " + i],
    resources: "Atlas",
    methods: "Group",
    assessment: "Quiz",
    reference: "Book",
    periods: 2,
    document_data: { hidden: "raw data" },
  })),
  terms: [
    { name: "Term", period_type: "teaching", start_date: "2026-01-12", end_date: "2026-09-25" },
  ],
  periodsPerWeek: 2,
  periodMinutes: 40,
  options: { registered_boys: 10, payment_provider: "mpesa" as const },
};
describe("unpaid document response", () => {
  it("sends only the first two planned lessons and no workbook rows", () => {
    const data = previewInput({ ...sample, layout: "lesson_plan" });
    expect(data.programme.lessons).toHaveLength(2);
    expect(data.programme.rows).toHaveLength(0);
    expect(data.total).toBeGreaterThan(2);
    expect(data.language).toBe("sw");
    expect(data.options).toEqual({ registered_boys: 10 });
    expect(JSON.stringify(data)).not.toMatch(/raw data|Map 23/);
  });
  it.each(["scheme_of_work", "logbook"])("limits %s input and excludes lesson stages", (layout) => {
    const data = previewInput({ ...sample, layout });
    expect(data.programme.lessons).toHaveLength(0);
    expect(data.programme.rows.length).toBeLessThanOrEqual(18);
    expect(data.programme.rows[0]?.main_activity).toBe("Map 0");
    expect(data.truncated).toBe(true);
    expect(JSON.stringify(data)).not.toMatch(/raw data|Map 23|stageContent/);
  });
});
