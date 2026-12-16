import { describe, expect, it } from "vitest";
import {
  buildLessons,
  buildLogbook,
  buildScheme,
  isTeachingDate,
  lessonStages,
  teachingWeeks,
  validateTimetable,
  weeklyLessons,
  type Item,
} from "@/lib/schedule";

const item = (periods: number): Item => ({
  id: String(periods),
  sequence_order: 0,
  main_competence: "",
  specific_competence: "",
  main_activity: "",
  specific_activities: [],
  periods,
  reference: "",
  methods: "",
  resources: "",
  assessment: "",
});
const terms = [
  { name: "T1", period_type: "teaching", start_date: "2026-01-12", end_date: "2026-01-30" },
  { name: "B", period_type: "break", start_date: "2026-02-01", end_date: "2026-02-10" },
];

describe("lesson period math", () => {
  it("80-minute double lesson is 10/40/20/10", () =>
    expect(lessonStages(2).map((s) => s.minutes)).toEqual([10, 40, 20, 10]));
  it("40-minute single lesson is 5/20/10/5", () =>
    expect(lessonStages(1).map((s) => s.minutes)).toEqual([5, 20, 10, 5]));
  it("7 periods a week is three doubles and one single", () =>
    expect(weeklyLessons(7)).toEqual([2, 2, 2, 1]));
});

describe("calendar", () => {
  it("only counts weeks in teaching terms", () => expect(teachingWeeks(terms)).toHaveLength(3));
  it("schedules items across weeks by periods", () => {
    const rows = buildScheme([item(4), item(8)], terms, 4);
    expect(rows.map((r) => r.weeks)).toEqual(["WEEK 2", "WEEK 3 - WEEK 4"]);
  });
  const calendar2027 = [
    { name: "Term 1a", period_type: "teaching", start_date: "2027-01-11", end_date: "2027-01-29" },
    {
      name: "Mapinduzi Day",
      period_type: "holiday",
      start_date: "2027-01-12",
      end_date: "2027-01-12",
    },
  ];
  it("allocates no lesson on the administrator-set 2027 public holiday and carries content forward", () => {
    const lessons = buildLessons([item(4)], calendar2027, 2, 40, [
      { day: 2, start: "08:00", periods: 2 },
    ]);
    expect(lessons.map((lesson) => lesson.date.toISOString().slice(0, 10))).toEqual([
      "2027-01-19",
      "2027-01-26",
    ]);
    expect(lessons.map((lesson) => lesson.periods)).toEqual([2, 2]);
  });
  it("never allocates sessions in overlapping breaks or examinations", () => {
    const blocked = [
      ...calendar2027,
      {
        name: "Midterm",
        period_type: "examination",
        start_date: "2027-01-18",
        end_date: "2027-01-20",
      },
      { name: "Break", period_type: "break", start_date: "2027-01-21", end_date: "2027-01-24" },
    ];
    expect(
      buildLessons([item(4)], blocked, 2, 40, [{ day: 2, start: "08:00", periods: 2 }]).map(
        (lesson) => lesson.date.toISOString().slice(0, 10),
      ),
    ).toEqual(["2027-01-26"]);
  });
  it("logbook dates are actual weekday sessions, excluding holidays", () => {
    const blocked = [
      ...calendar2027,
      {
        name: "Friday holiday",
        period_type: "holiday",
        start_date: "2027-01-15",
        end_date: "2027-01-15",
      },
    ];
    const rows = buildLogbook([item(6)], blocked, 6);
    expect(rows[0]?.startDate.toISOString().slice(0, 10)).toBe("2027-01-11");
    expect(rows[0]?.endDate.toISOString().slice(0, 10)).toBe("2027-01-18");
    for (const row of rows) {
      expect(isTeachingDate(row.startDate, blocked)).toBe(true);
      expect(isTeachingDate(row.endDate, blocked)).toBe(true);
      expect([row.startDate.getUTCDay(), row.endDate.getUTCDay()]).toEqual([1, 1]);
    }
  });
  it("rejects weekend lesson slots", () => {
    expect(validateTimetable([{ day: 6, start: "08:00", periods: 2 }], 2, 40)).toHaveLength(1);
    expect(
      buildLessons([item(4)], calendar2027, 2, 40, [{ day: 6, start: "08:00", periods: 2 }]),
    ).toEqual([]);
  });
  it("includes midweek term starts without duplicate sessions from overlapping teaching terms", () => {
    const partial = [
      { name: "Term", period_type: "teaching", start_date: "2027-01-13", end_date: "2027-01-15" },
    ];
    expect(
      buildLessons([item(4)], [...partial, ...partial], 4).map((lesson) =>
        lesson.date.toISOString().slice(0, 10),
      ),
    ).toEqual(["2027-01-13"]);
  });
});

import { withBreaks, lessonDates, presentCount, stripNumbering } from "@/lib/schedule";
describe("document extras", () => {
  it("puts a break row before the first row after it", () => {
    const rows = [
      { startDate: new Date("2026-03-23T00:00:00Z") },
      { startDate: new Date("2026-04-13T00:00:00Z") },
    ];
    const out = withBreaks(rows, [
      {
        name: "Mid-Term Break",
        period_type: "break",
        start_date: "2026-03-28",
        end_date: "2026-04-12",
      },
    ]);
    expect(out.map((r) => ("kind" in r ? "break" : "row"))).toEqual(["row", "break", "row"]);
  });
  it("lesson dates follow chosen weekdays or stay blank", () => {
    const mon = new Date("2026-01-12T00:00:00Z"),
      wed = new Date("2026-01-14T00:00:00Z");
    expect(lessonDates([{ date: mon }, { date: wed }], [])).toEqual([null, null]);
    const r = lessonDates([{ date: mon }, { date: wed }], [2, 4]);
    expect(r.map((x) => x?.getUTCDay())).toEqual([2, 4]);
  });
  it("present attendance stays within 85-100% of registered", () => {
    for (let s = 1; s < 50; s++) {
      const p = presentCount(40, s);
      expect(p).toBeGreaterThanOrEqual(34);
      expect(p).toBeLessThanOrEqual(40);
    }
  });
  it("strips numbering", () => {
    expect(stripNumbering("1.0 Demonstrate skills")).toBe("Demonstrate skills");
    expect(stripNumbering("(a) Describe maps")).toBe("Describe maps");
  });
});

import { rotateActivities } from "@/lib/schedule";
describe("rotateActivities", () => {
  it("gives consecutive lessons of one topic different activities", () => {
    const a = ["A", "B", "C"];
    expect(rotateActivities(a, 0)).toEqual(["A", "B"]);
    expect(rotateActivities(a, 1)).toEqual(["C", "A"]);
    expect(rotateActivities(a, 2)).toEqual(["B", "C"]);
  });
});
