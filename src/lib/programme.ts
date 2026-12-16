import {
  buildLessons,
  fmtDate,
  lessonStages,
  teachingWeeks,
  isTeachingDate,
  type Term,
  type Item,
  type Lesson,
  type SchemeRow,
  type TeachingSlot,
} from "./schedule";
import { teachingPlan } from "./lesson-defaults";
import { periodText, STAGES, weeklyData, type StageContent } from "./weekly-workbook";
import { validOrientation, programmeTerms } from "./programme-rules";

type ProgrammeInput = {
  items: Item[];
  terms: Term[];
  klass: string;
  subject: string;
  year: number;
  advanced?: boolean;
  orientation?: number;
  periodsPerWeek: number;
  minutes: number;
  slots?: TeachingSlot[];
};
const orientationTopics = [
  [
    "Explore classroom routines and complete an individual starting task",
    "Follow two classroom instructions and complete a short baseline task without help",
  ],
  [
    "Use the textbook and equipment safely",
    "Find a named topic and identify two rules for using its materials",
  ],
  ["Build a subject vocabulary list", "Explain three subject terms using familiar examples"],
  [
    "Read and follow instructions",
    "Complete three ordered steps and check the result with a partner",
  ],
  ["Read a short text, diagram or table", "Identify the main idea and two supporting details"],
  ["Explain an answer to a partner", "Give one reason for an answer and respond to one question"],
  [
    "Practise a skill identified in the starting task",
    "Correct one earlier error and explain the change",
  ],
  [
    "Review progress and set a learning goal",
    "Compare two pieces of work and set a specific learning target",
  ],
];
const orientationSw = [
  [
    "Kufahamu taratibu za darasani na kufanya zoezi la awali",
    "Kufuata maelekezo mawili na kujibu maswali ya awali bila msaada",
  ],
  ["Kutumia kitabu na zana kwa usalama", "Kutafuta mada na kutaja kanuni mbili za kutumia zana"],
  ["Kuandaa orodha ya msamiati wa somo", "Kufafanua maneno matatu kwa kutumia mifano"],
  ["Kusoma na kufuata maelekezo", "Kutekeleza hatua tatu kwa mpangilio na kuhakiki kazi na mwenza"],
  ["Kusoma matini, mchoro au jedwali", "Kubaini wazo kuu na maelezo mawili ya kulithibitisha"],
  ["Kufafanua jibu kwa mwenza", "Kutoa sababu moja ya jibu na kujibu swali moja"],
  [
    "Kufanyia mazoezi stadi iliyobainishwa katika zoezi la awali",
    "Kusahihisha kosa moja na kueleza marekebisho",
  ],
  [
    "Kutathmini maendeleo na kuweka lengo",
    "Kulinganisha kazi mbili na kuweka lengo mahususi la kujifunza",
  ],
];
function orientationItem(
  i: number,
  count: number,
  periods: number,
  sw: boolean,
  subject: string,
): Item {
  const idx = count > 1 && i === count - 1 ? 7 : i;
  const [activity, objective] = (sw ? orientationSw : orientationTopics)[idx]!;
  const main = sw ? "Utambulisho na upimaji wa awali" : "Orientation & Baseline";
  return {
    id: "orientation-" + (i + 1),
    sequence_order: i - count,
    periods,
    language: sw ? "sw" : "en",
    main_competence: main + " · " + subject,
    specific_competence: sw ? "Kujiandaa kujifunza " + subject : "Develop readiness for " + subject,
    main_activity: activity!,
    specific_activities: [objective!],
    assessment: sw
      ? "Rekodi stadi alizomudu na msaada anaohitaji."
      : "Record demonstrated skills and the support needed.",
    methods: sw
      ? "Maswali ya mdomo na kazi binafsi"
      : "Oral questions and individual diagnostic work",
    resources: sw
      ? "Kitabu, karatasi ya maswali na daftari"
      : "Textbook, diagnostic worksheet and exercise book",
    reference: sw ? "Zoezi la awali la shule" : "School baseline task",
  };
}

const weekKey = (date: Date) => date.getTime() - ((date.getUTCDay() + 6) % 7) * 86400000;
const total = (items: { periods: number }[]) => items.reduce((sum, r) => sum + r.periods, 0);
const unique = (xs: string[]) => [...new Set(xs.filter(Boolean))].join("\n");

// Retain one period for each activity, then distribute remaining time proportionally.
// The source workbook keeps the original TIE totals even for a shortened programme.
export function fitPeriods(items: Item[], capacity: number): Item[] {
  const requested = total(items);
  if (requested <= capacity) return items;
  if (capacity < items.length) return [];
  const remaining = capacity - items.length;
  let weight = 0,
    used = 0;
  return items.map((item) => {
    weight += item.periods - 1;
    const end = Math.round((remaining * weight) / (requested - items.length));
    const periods = 1 + end - used;
    used = end;
    const data = weeklyData(item.document_data);
    if (!data || periods === item.periods) return { ...item, periods };
    // Preserve the activities of older period-by-period imports when combining periods.
    const joined = Array.from({ length: periods }, (_, i) => {
      const source = data.periods.slice(
        Math.floor((i * item.periods) / periods),
        Math.floor(((i + 1) * item.periods) / periods),
      );
      const field = (key: "activity" | "objective" | "resources" | "reference") =>
        unique(source.map((p) => p[key]));
      return {
        activity: field("activity"),
        objective: field("objective"),
        resources: field("resources"),
        reference: field("reference"),
        stages: (source[0]?.stages ?? []).map((st, j) => {
          const text = (k: "teach" | "learn" | "assess") =>
            unique(source.map((p) => p.stages[j]?.[k] ?? ""));
          return { ...st, teach: text("teach"), learn: text("learn"), assess: text("assess") };
        }),
      };
    });
    return { ...item, periods, document_data: { ...data, periods: joined } };
  });
}

// Reconstruct contiguous learning activities from the older machine-drafted
// A-level rows, which could split one activity across many weeks or include
// two different activities within a double lesson. Leave teacher entries alone.
export function programmeItems(items: Item[]): Item[] {
  const result: Item[] = [];
  let previous: Item | undefined;
  for (const item of items) {
    const data = weeklyData(item.document_data);
    if (
      !data ||
      data.format === "legacy" ||
      data.periods.length !== item.periods ||
      !data.periods.length ||
      data.lesson_remarks ||
      data.remarks ||
      !data.periods.every(
        (p) =>
          p.activity.includes("Focus:") &&
          p.stages[1]?.teach.includes("Model the first step of this task") &&
          p.stages[1]?.assess.includes("Syllabus criterion:"),
      )
    ) {
      result.push(item);
      previous = undefined;
      continue;
    }
    data.periods.forEach((p, i) => {
      const read = (text: string) => periodText(text, i + 1).trim();
      const main = read(data.lesson_main) || read(item.main_competence);
      const specific = read(data.lesson_specific) || read(item.specific_competence);
      const activity = read(data.lesson_activity) || read(item.main_activity);
      const resources = p.resources.split("|")[0]!.trim();
      if (
        previous &&
        previous.specific_competence === specific &&
        previous.main_competence === main &&
        (previous.main_activity === activity ||
          (/ and$/i.test(previous.main_activity) && /^financial statements/i.test(activity)) ||
          (/^financial statements/i.test(activity) &&
            previous.main_activity.endsWith(" and " + activity)))
      ) {
        if (previous.main_activity.endsWith(" and") && previous.main_activity !== activity)
          previous.main_activity += " " + activity;
        previous.periods++;
        previous.resources = unique([...previous.resources.split("\n"), resources]);
        return;
      }
      previous = {
        ...item,
        id: item.id + "-activity-" + i,
        periods: 1,
        main_competence: main,
        specific_competence: specific,
        main_activity: activity,
        specific_activities: [],
        methods: read(item.methods),
        resources,
        reference: p.reference,
        document_data: null,
        assessment: p.stages[1]!.assess.split("Syllabus criterion:")[1]!.trim(),
      };
      result.push(previous);
    });
  }
  return result;
}

function planSession(
  lesson: Lesson,
  index: number,
  count: number,
  sw: boolean,
  minutes: number,
  subject: string,
  early: boolean,
  previous: string,
): Lesson {
  if (lesson.stageContent) return lesson;
  const it = lesson.item;
  const plan = teachingPlan(
    it,
    subject,
    sw,
    index,
    count,
    early,
    it.id.startsWith("orientation-"),
    previous,
    lesson.no - 1,
  );
  const stages = lessonStages(lesson.periods, minutes);
  const stageContent: StageContent[] = stages.map((stage, i) => ({
    ...stage,
    ...plan.steps[STAGES[i]!],
  }));
  return {
    ...lesson,
    item: {
      ...it,
      specific_activities: plan.activity.split("\n"),
      resources: plan.resources,
      methods: plan.methods,
      assessment: plan.tools,
    },
    objective: plan.activity,
    stages,
    stageContent,
  };
}

function allocate(input: ProgrammeInput) {
  const { klass, year, subject, periodsPerWeek, minutes, slots = [], orientation = 0 } = input;
  const items = programmeItems(input.items);
  const terms = programmeTerms(input.terms, klass, year, input.advanced);
  const sw = items[0]?.language === "sw";
  const count = validOrientation(klass, orientation) ? orientation : 0;
  const weeks = teachingWeeks(terms).filter((w) =>
    [0, 1, 2, 3, 4].some((d) => isTeachingDate(new Date(+w.start + d * 86400000), terms)),
  );
  // Count teaching weeks with at least one meeting for this subject.
  const cap = new Map<number, number>();
  // Use exactly the same timetable as the output, including single lessons lost to holidays.
  if (items[0]) {
    const probe = { ...items[0], periods: weeks.length * periodsPerWeek + 1, document_data: null };
    for (const l of buildLessons([probe], terms, periodsPerWeek, minutes, slots)) {
      const w = weekKey(l.date);
      cap.set(w, (cap.get(w) ?? 0) + l.periods);
    }
  }
  const first = weeks.filter((w) => cap.has(+w.start)).slice(0, count);
  const intro = first
    .map((w, i) => orientationItem(i, count, cap.get(+w.start) ?? 0, sw, subject))
    .filter((x) => x.periods);
  const capacity = [...cap.values()].reduce((n, v) => n + v, 0) - total(intro);
  const adjusted = fitPeriods(items, capacity);
  const scheduled = [...intro, ...adjusted];
  const raw = buildLessons(scheduled, terms, periodsPerWeek, minutes, slots);
  return { items, terms, weeks, intro, capacity, scheduled, raw, sw };
}

// Compute only the timetable and totals for the wizard, using the same allocation
// rules as the document. Full workbook rows are unnecessary at this stage.
export function estimateProgramme(input: Omit<ProgrammeInput, "items"> & { loads: number[] }) {
  const placeholders = input.loads.map((periods, sequence_order) => ({
    id: String(sequence_order),
    sequence_order,
    periods,
    specific_activities: [],
    main_activity: "",
    main_competence: "",
    specific_competence: "",
    methods: "",
    resources: "",
    assessment: "",
    reference: "",
  }));
  const { items, capacity, intro, raw } = allocate({ ...input, items: placeholders });
  return {
    capacity,
    requested: total(items),
    reserved: total(intro),
    shortage: items.length > capacity,
    adjusted: total(items) > capacity,
    finish: raw.length ? fmtDate(raw.at(-1)!.date) : "",
  };
}

export function makeProgramme(input: ProgrammeInput) {
  const { klass, subject, minutes } = input;
  const { items, terms, weeks, intro, capacity, scheduled, raw, sw } = allocate(input);
  const sizes = new Map<string, number>(),
    next = new Map<string, number>();
  const early = /^(?:Darasa la (?:Kwanza|Pili)|Standard (?:One|Two|I|II))$/i.test(klass);
  for (const l of raw) {
    const key = l.item.id;
    sizes.set(key, (sizes.get(key) ?? 0) + 1);
  }
  const source = new Map(scheduled.map((r) => [r.id, r]));
  let priorActivity = "";
  const lessons = raw.map((l) => {
    const id = l.item.id,
      index = next.get(id) ?? 0;
    next.set(id, index + 1);
    // The block planner sequences all the source tasks, so do not apply the
    // older two-at-a-time activity rotation a second time.
    const session = l.stageContent ? l : { ...l, item: source.get(id)! };
    const planned = planSession(
      session,
      index,
      sizes.get(id)!,
      sw,
      minutes,
      subject,
      early,
      priorActivity,
    );
    priorActivity = planned.item.specific_activities.at(-1) ?? "";
    return planned;
  });
  const byWeek = new Map<string, SchemeRow>();
  for (const l of lessons) {
    const original = source.get(l.item.id)!;
    const generated = !weeklyData(original.document_data);
    const it = generated
      ? {
          ...original,
          methods: l.item.methods,
          assessment: l.item.assessment,
          resources: l.item.resources,
        }
      : original;
    const monday = weekKey(l.date),
      id = it.id + "-" + monday;
    const w = weeks.find((w) => +w.start === monday)!;
    let row = byWeek.get(id);
    if (!row) {
      const methods =
        it.methods.length > 180
          ? [...it.methods.matchAll(/(?:^|[.!?]\s+)([^:.!?]{2,56}):/g)].map((m) => m[1]).join(", ")
          : "";
      row = {
        ...it,
        id,
        methods: methods || it.methods,
        periods: 0,
        startDate: l.date,
        endDate: l.date,
        month: w.month,
        weeks: "WEEK " + w.weekOfMonth,
        specific_activities: [],
      };
      byWeek.set(id, row);
    }
    if (generated) {
      for (const key of ["methods", "assessment", "resources"] as const) {
        row[key] = unique([...(row[key] || "").split("\n"), it[key]]);
      }
    }
    row.periods += l.periods;
    if (l.date < row.startDate) row.startDate = l.date;
    if (l.date > row.endDate) row.endDate = l.date;
    row.specific_activities = [
      ...new Set([...row.specific_activities, ...l.item.specific_activities]),
    ];
  }
  return {
    rows: [...byWeek.values()],
    lessons,
    terms,
    capacity,
    requested: total(items),
    reserved: total(intro),
    shortage: items.length > capacity,
    adjusted: total(items) > capacity,
    finish: lessons.length ? fmtDate(lessons.at(-1)!.date) : "",
  };
}
