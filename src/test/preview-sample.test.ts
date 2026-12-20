import { describe, expect, it } from "vitest";
import { samplePreview } from "../lib/preview-sample.server";

describe("browser-independent preview", () => {
  it.each(["lesson_plan", "scheme_of_work", "logbook"])(
    "limits %s to two watermarked samples",
    (layout) => {
      const result = samplePreview({
        layout,
        header: {
          teacher: "A & B",
          school: "<script>Alert</script>",
          klass: "Form One",
          subject: "Geography",
          year: 2026,
        },
        items: Array.from({ length: 16 }, (_, i) => ({
          id: String(i),
          sequence_order: i,
          main_competence: "Geography",
          specific_competence: "Maps",
          main_activity: "Study maps",
          specific_activities: [i > 5 ? "HiddenMarker" : "Draw maps"],
          periods: 4,
          reference: "Book",
          methods: "Discuss",
          resources: "Maps",
          assessment: "Sketch",
          document_data: {},
          language: "en",
        })),
        terms: [
          {
            name: "Term 1",
            period_type: "teaching",
            start_date: "2026-01-12",
            end_date: "2026-05-29",
          },
        ],
        periodsPerWeek: 4,
        periodMinutes: 40,
        options: {},
      });
      expect(result.pages).toHaveLength(2);
      expect(result.simplified).toBe(true);
      if (layout !== "lesson_plan") expect(result.total).toBeNull();
      for (const url of result.pages) {
        const svg = decodeURIComponent(url.slice(url.indexOf(",") + 1));
        expect(svg).toContain("MwalimuPDF · PREVIEW");
        expect(svg).toContain("A &amp; B");
        expect(svg).not.toMatch(/HiddenMarker|<script>|document_data/);
        expect(
          new DOMParser().parseFromString(svg, "image/svg+xml").documentElement.nodeName,
        ).toEqual("svg");
      }
    },
  );
});
