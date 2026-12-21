import { describe, it, expect } from "vitest";
import { activityGroups, describeActivities, orderedActivities } from "@/lib/activity-order";
import { makeProgramme } from "@/lib/programme";
import { weeklyData } from "@/lib/weekly-workbook";
import type { Item } from "@/lib/schedule";

function row(id: string, title: string, tasks: string[], specific = "Measurement"): Item {
  return {
    id,
    sequence_order: 1,
    main_competence: "Physics",
    specific_competence: specific,
    main_activity: title,
    specific_activities: [tasks.join("; ")],
    periods: tasks.length,
    methods: "Discuss",
    resources: "Book",
    reference: "Textbook",
    assessment: "Quiz",
    document_data: {
      version: 3,
      lesson_main: "Physics",
      lesson_specific: specific,
      lesson_activity: title,
      periods: tasks.map((activity, i) => ({
        activity,
        reference: "Ref " + id + i,
        resources: "Tools " + id + i,
        objective: activity,
        stages: [
          {
            name: "Introduction",
            minutes: 40,
            teach: "Teach " + id + i,
            learn: "Learn " + id + i,
            assess: "Check " + id + i,
          },
        ],
      })),
    },
  };
}
const input = [
  row("a", "Length", ["Length", "Length"]),
  row("b", "Length; Mass", ["Length", "Mass", "Mass"]),
  row("c", "Mass", ["Mass"]),
  row("d", "Length", ["Length"]),
  row("e", "Length", ["Length"], "Motion"),
];
const topics = (items: Item[]) => describeActivities(activityGroups(items));
describe("activity selection", () => {
  it("keeps adjacent continuations together without merging different competences or later repetitions", () => {
    expect(topics(input).map((t) => [t.main_activity, t.periods])).toEqual([
      ["Length", 3],
      ["Mass", 3],
      ["Length", 1],
      ["Length", 1],
    ]);
    expect(topics(input)[1]?.details).toEqual(["Mass"]);
  });
  it("moves the chosen activities once and preserves the remaining syllabus order", () => {
    const items = orderedActivities(input, ["e", "b:1", "e", "bad-id"]);
    expect(items.map((r) => r.id)).toEqual(["e", "b:1", "c", "a", "b:0", "d"]);
    expect(weeklyData(items[1]?.document_data)?.periods.map((p) => p.reference)).toEqual([
      "Ref b1",
      "Ref b2",
    ]);
    expect(weeklyData(input[1]?.document_data)?.periods).toHaveLength(3);
  });
  it("carries the order and stage content into the lessons and the scheme/logbook rows", () => {
    const items = orderedActivities(input, ["b:1"]);
    const result = makeProgramme({
      items,
      terms: [
        { name: "I", period_type: "teaching", start_date: "2027-01-11", end_date: "2027-05-21" },
      ],
      klass: "Form One",
      subject: "Physics",
      year: 2027,
      periodsPerWeek: 3,
      minutes: 40,
    });
    expect(result.rows[0]?.main_activity).toBe("Mass");
    expect(result.lessons[0]?.item.main_activity).toBe("Mass");
    expect(result.lessons[0]?.stageContent?.[0]?.teach).toContain("Teach b1");
    for (const list of [result.rows, result.lessons])
      expect(list.reduce((n, r) => n + r.periods, 0)).toBe(8);
  });
  it("uses numbered headings even for identical specific activities", () => {
    const mixed = row("f", "Length; Mass", ["Compare", "Compare"]);
    weeklyData(mixed.document_data)!.lesson_activity = "P1: Length\nP2: Mass";
    expect(topics([mixed]).map((t) => t.main_activity)).toEqual(["Length", "Mass"]);
  });
  it("uses distinct period labels for unclear headings without inventing allocations", () => {
    const mixed = row("g", "Length; Mass", ["Measure a desk", "Weigh a bag", "Weigh a bag"]);
    expect(topics([mixed]).map((t) => [t.main_activity, t.periodLabel, t.periods])).toEqual([
      ["Measure a desk", true, 1],
      ["Weigh a bag", true, 2],
    ]);
  });
  it("keeps examples inside parentheses attached to a single activity", () => {
    const title = "Explore genetics (inheritance; variation)";
    const group = topics([row("h", title, ["Discuss inheritance", "Identify variation"])]);
    expect(group).toHaveLength(1);
    expect(group[0]).toMatchObject({ main_activity: title, periods: 2, shared: false });
  });
  it("leaves unsplittable source rows intact", () => {
    const source = { ...input[1]!, document_data: { version: 4 } };
    expect(orderedActivities([source], ["b"])).toEqual([source]);
    expect(topics([source])[0]?.shared).toBe(true);
  });
});
