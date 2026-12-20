import { describe, expect, it } from "vitest";
import { classes, classification, curriculum, fields, subjectOptions } from "@/lib/curriculum";

describe("Tanzania subject registrations", () => {
  it("has one stable code per subject and no duplicate registrations", () => {
    const codes = new Map<string, string>();
    const names = new Map<string, string>();
    const pairs = new Set<string>();
    for (const row of curriculum) {
      expect(row.name.length).toBeLessThanOrEqual(80);
      expect(row.code.length).toBeLessThanOrEqual(12);
      expect(names.get(row.code) ?? row.name).toBe(row.name);
      expect(codes.get(row.name) ?? row.code).toBe(row.code);
      codes.set(row.name, row.code);
      names.set(row.code, row.name);
      pairs.add(row.name + "|" + row.klass.name);
    }
    expect(pairs.size).toEqual(curriculum.length);
    expect(classes.map((c) => curriculum.filter((r) => r.klass === c).length)).toEqual([
      13, 13, 11, 11, 11, 15, 7, 114, 114, 122, 122, 37, 37, 7, 7, 11, 11, 11, 15, 7,
    ]);
  });

  it("covers both 30-period early primary timetables and the revised upper primary subjects", () => {
    for (const grade of classes.slice(0, 2)) {
      for (const group of ["sw", "en"]) {
        const entries = curriculum.filter((r) => r.klass === grade && r.group === group);
        expect(entries.reduce((n, r) => n + (r.periods ?? 0), 0)).toBe(30);
      }
      expect(classification("Hisabati", grade.name)).toBeUndefined();
    }
    expect(classification("Kuhesabu", "Darasa la Kwanza")?.periods).toBe(7);
    expect(classification("Hisabati", "Darasa la Tatu")?.periods).toBe(6);
    expect(classification("Sayansi", "Darasa la Saba")).toBeUndefined();
    expect(classification("Sayansi na Teknolojia", "Darasa la Saba")?.group).toBe("legacy");
  });

  it("keeps independent English-medium timetables through Standard Seven", () => {
    for (const name of ["Standard One", "Standard Two"]) {
      const entries = curriculum.filter((r) => r.klass.name === name);
      expect(entries.every((r) => r.group === "en")).toBe(true);
      expect(entries.reduce((sum, r) => sum + (r.periods ?? 0), 0)).toBe(30);
    }
    expect(classification("Science", "Standard Three")?.periods).toBe(5);
    expect(classification("Mathematics", "Standard Six")?.periods).toBe(6);
    expect(classification("Science and Technology", "Standard Seven")?.group).toBe("legacy");
    expect(classification("Hisabati", "Standard Three")).toBeUndefined();
  });

  it("applies the Form III start rule and separates trade options from the six core subjects", () => {
    expect(Object.keys(fields)).toHaveLength(15);
    for (const grade of classes.filter((c) => c.level === "O-Level")) {
      expect(curriculum.filter((r) => r.klass === grade && r.group === "core")).toHaveLength(6);
      expect(curriculum.filter((r) => r.klass === grade && r.group === "occupation")).toHaveLength(
        79,
      );
      for (const name of [
        "Fasihi ya Kiswahili",
        "Literature in English",
        "Additional Mathematics",
      ]) {
        expect(!!classification(name, grade.name)).toBe(grade.rank >= 3);
      }
    }
    expect(classification("Physics", "Form Six")?.group).toBe("advanced");
    expect(classification("Additional Mathematics", "Form Five")).toBeUndefined();
    expect(classification("Advanced Mathematics", "Form Five")?.group).toBe("advanced");
    expect(classification("Basic Applied Mathematics", "Form Five")?.group).toBe("supporting");
  });

  it("respects live switches and school-created subjects when filtering", () => {
    const catalog = {
      classes: classes.map((c) => ({ ...c, id: c.name })),
      subjects: [
        { name: "Physics", id: "p", registered_class_ids: ["Form Three"], code: "PHY" },
        { name: "School elective", id: "s", registered_class_ids: ["Form One"], code: null },
      ],
    };
    expect(subjectOptions(catalog, "O-Level", "Form One").map((s) => s.group)).toEqual(["school"]);
    expect(subjectOptions(catalog, "O-Level", "Form Three").map((s) => s.group)).toEqual([
      "elective",
    ]);
    expect(subjectOptions(catalog, "O-Level", "")).toHaveLength(2);
    expect(subjectOptions(catalog, "A-Level", "")).toHaveLength(0);
  });
});
