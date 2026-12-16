import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { DocumentView } from "@/components/docs/DocumentView";
import { makeProgramme, programmeItems } from "@/lib/programme";
import { lessonStages, type Item } from "@/lib/schedule";
import { STAGES, type WeeklyData } from "@/lib/weekly-workbook";
import { iddrMinutes } from "@/lib/iddr";

const item: Item = {
  id: "example",
  sequence_order: 1,
  main_competence: "1.0 Participate safely in sport",
  specific_competence: "1.1 Demonstrate safe practices",
  main_activity:
    "(c) Describe the basic tenets of safety in sports (meaning, importance and practice)",
  specific_activities: [],
  periods: 1,
  resources: "Video",
  methods: "Discussion",
  reference: "Syllabus",
  assessment: "Explain how to reduce risks",
  document_data: { version: 4, syllabus: { page: "14", source: "sample" } },
  language: "en",
};
const terms = [
  { name: "Term 1", period_type: "teaching", start_date: "2027-07-12", end_date: "2027-10-14" },
];
const input = {
  items: [item],
  klass: "Form Five",
  advanced: true,
  subject: "Sport Studies",
  terms,
  year: 2027,
  periodsPerWeek: 1,
  minutes: 40,
};
const header = {
  klass: input.klass,
  subject: input.subject,
  teacher: "Example teacher",
  school: "Example school",
  year: "2027/28",
};
const render = (layout: string, items = [item]) =>
  renderToStaticMarkup(
    createElement(DocumentView, {
      layout,
      header,
      items,
      terms,
      periodsPerWeek: 1,
      periodMinutes: 40,
      locked: false,
      options: {
        registered_girls: 7,
        registered_boys: 8,
        textbook_reference: "Example class text (2024)",
      },
    }),
  );

describe("Revised curriculum document guidance", () => {
  it("scales the four stages without losing any minutes", () => {
    for (const total of [30, 35, 40, 45, 60, 70, 80, 90]) {
      const split = iddrMinutes(total);
      expect(split.reduce((a, b) => a + b)).toBe(total);
      expect(split.every((n) => n > 0)).toBe(true);
    }
    expect(lessonStages(1).map((s) => s.minutes)).toEqual([5, 20, 10, 5]);
  });
  it("uses the same activity in the scheme, lesson and logbook", () => {
    const plan = makeProgramme(input),
      lesson = plan.lessons[0]!,
      row = plan.rows[0]!;
    expect(row.specific_activities).toEqual(lesson.item.specific_activities);
    expect(row.assessment).toContain("checklist");
    expect(row.assessment).not.toBe(item.assessment);
    expect(lesson.stageContent?.[0]?.teach).toContain("helmet");
    expect(lesson.stageContent?.[1]?.learn).toContain("partner");
    expect(lesson.stageContent?.[2]?.teach).toContain("locally");
    expect(lesson.stageContent?.[3]?.assess).toContain("risk");
    for (const layout of ["scheme", "lesson_plan", "logbook"])
      expect(render(layout)).toContain("Explain safety practices in sports");
  });
  it("places assessment tools before references and provides the school fields", () => {
    const html = render("scheme");
    const cols = [
      "Main Competence",
      "Specific Competence",
      "Learning Activities",
      "Specific Learning Activities",
      "Month",
      "Week",
      "Number of Periods",
      "Teaching and Learning Methods",
      "Teaching and Learning Resources",
      "Assessment Tools / Methods",
      "References",
      "Remarks",
    ];
    const indexes = cols.map((s) => html.indexOf(">" + s + "</th>"));
    expect(indexes.every((i) => i > 0)).toBe(true);
    expect(indexes).toEqual([...indexes].sort((a, b) => a - b));
    expect(html).toContain("Example class text (2024)");
    expect(html).toContain("Term");
  });
  it("leaves attendance and outcome counts for the teacher", () => {
    const html = render("lesson_plan");
    expect(html).toContain("Realisation");
    expect(html).toContain(
      "_____ out of _____ students were able to explain safety practices in sports",
    );
    expect(html).not.toContain("Feedback and next teaching step");
    expect(html).not.toContain("Most students");
    expect(html).toContain("Subsequent remedial measures");
    expect(html).toMatch(/>15<\/td>(?:<td[^>]*><\/td>){3}/);
  });
  it("uses the Kiswahili model and a familiar local task", () => {
    const html = render("lesson_plan", [
      { ...item, language: "sw", main_activity: "Kutambua namba za kirumi (hadi M)" },
    ]);
    for (const label of [
      "Kuendeleza ujenzi wa umahiri",
      "Kubuni",
      "Tathmini",
      "Wanafunzi _____ kati ya _____ waliweza",
      "Kuoanisha alama",
    ])
      expect(html).toContain(label);
  });
  it("keeps pupil tasks distinct throughout an extended learning activity", () => {
    const main_activity =
      "Describe the Earth (origin, shape, size, position and movements of the earth in the solar system, and parallels and meridians)";
    const plan = makeProgramme({
      ...input,
      subject: "Geography",
      items: [{ ...item, main_activity, periods: 24 }],
      periodsPerWeek: 4,
    });
    const tasks = plan.lessons.map((l) => l.item.specific_activities[0]);
    expect(new Set(tasks).size).toBe(tasks.length);
    expect(tasks.join(" ")).toContain("meridians");
  });
  it("retains an explicitly authored weekly plan and its stage lengths", () => {
    const data: WeeklyData = {
      version: 3,
      lesson_main: "A",
      lesson_specific: "B",
      lesson_activity: "C",
      remarks: "",
      lesson_remarks: "",
      periods: [
        {
          activity: "Teacher's task",
          objective: "Analyse",
          reference: "Class text",
          resources: "Picture",
          stages: STAGES.map((name, i) => ({
            name,
            minutes: [5, 18, 12, 5][i]!,
            teach: "Use the picture",
            learn: "Explain",
            assess: "Evidence given",
          })),
        },
      ],
    };
    const result = makeProgramme({ ...input, items: [{ ...item, document_data: data }] })
      .lessons[0]!;
    expect(result.item.specific_activities).toEqual(["Teacher's task"]);
    expect(result.stages.map((s) => s.minutes)).toEqual([5, 18, 12, 5]);
    expect(result.stageContent?.[1]?.teach).toBe("Use the picture");
  });
  it("reassembles the previously generated weekly blocks without changing the source", () => {
    const data: WeeklyData = {
      version: 3,
      lesson_main: "A",
      lesson_specific: "B",
      lesson_activity: "P1: Inventories\nP2: Inventories\nP3: Payroll",
      remarks: "",
      lesson_remarks: "",
      periods: [1, 2, 3].map((i) => ({
        activity: "Focus: task " + i,
        objective: "",
        resources: "Ledger",
        reference: "",
        stages: STAGES.map((name) => ({
          name,
          minutes: 10,
          teach: "Model the first step of this task",
          learn: "Discuss",
          assess: "Syllabus criterion: Accurate account",
        })),
      })),
    };
    const row = { ...item, periods: 3, document_data: data };
    expect(programmeItems([row]).map((x) => [x.main_activity, x.periods])).toEqual([
      ["Inventories", 2],
      ["Payroll", 1],
    ]);
    expect(data.periods).toHaveLength(3);
    expect(
      programmeItems([{ ...row, document_data: { ...data, lesson_remarks: "Teacher notes" } }]),
    ).toHaveLength(1);
  });
});

describe("Workbook-based lesson stages and outcomes", () => {
  it("uses both selected tasks once in the double lesson", () => {
    const html = render("lesson_plan", [
      {
        ...item,
        main_activity: "Explore plants",
        specific_activities: [
          "Describe the parts of a leaf.",
          "Explain how leaves exchange gases.",
        ],
      },
    ]);
    expect(html).toContain(
      "_____ out of _____ students were able to describe the parts of a leaf and explain how leaves exchange gases.",
    );
    expect(html).not.toContain("Physics");
  });
  it("connects a new task to the preceding activity and gives the class a practical check", () => {
    const plan = makeProgramme({
      ...input,
      subject: "Mathematics",
      items: [
        { ...item, main_activity: "Explain the meaning of mathematics" },
        { ...item, id: "second", main_activity: "Identify branches of mathematics" },
      ],
    });
    const stages = plan.lessons[1]!.stageContent!;
    expect(stages[0]?.teach).toContain("Explain the meaning of mathematics");
    expect(stages[1]?.teach).toContain("branches of mathematics");
    expect(stages[2]?.learn).toContain("Classify");
    expect(stages[3]?.assess).toContain("Marking guide");
  });
});
