import { describe, expect, it } from "vitest";
import { parseContentRows } from "@/lib/content-import";

describe("Excel content validation", () => {
  it("carries competence down from merged cells and splits activities", () => {
    const { rows, errors } = parseContentRows([
      {
        "Main Competence": "1.0 Earth",
        "Specific Competence": "1.1 Structure",
        "Main Activity": "Describe layers",
        "Specific Activities": "Discuss; Draw",
        Periods: 4,
      },
      { "Main Activity": "Explain rocks", Periods: "6" },
    ]);
    expect(errors).toEqual([]);
    expect(rows[1]?.main_competence).toBe("1.0 Earth");
    expect(rows[0]?.specific_activities).toEqual(["Discuss", "Draw"]);
  });
  it("rejects rows with missing activity or bad periods", () => {
    const { errors } = parseContentRows([
      { "Main Competence": "x", Periods: 2 },
      { "Main Competence": "x", "Main Activity": "y", Periods: 0 },
    ]);
    expect(errors).toHaveLength(2);
  });
});
