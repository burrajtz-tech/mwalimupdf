import { iddrMinutes } from "./iddr";
import { stripNumbering } from "./lesson-defaults";
export { stripNumbering };
import { weeklyData, periodText, STAGES, type StageContent } from "./weekly-workbook";
// Pure document-generation rules: calendar → teaching weeks → scheme rows, lessons and logbook rows.
export type Term = { name: string; period_type: string; start_date: string; end_date: string };
export type Item = {
  id: string;
  sequence_order: number;
  main_competence: string;
  specific_competence: string;
  main_activity: string;
  specific_activities: string[];
  periods: number;
  reference: string;
  methods: string;
  resources: string;
  assessment: string;
  document_data?: unknown;
  language?: string;
};
export type Week = { start: Date; month: string; weekOfMonth: number };

const MONTHS = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
];
const d = (s: string) => new Date(s + "T00:00:00Z");
const addDays = (x: Date, n: number) => new Date(x.getTime() + n * 86400000);
export const fmtDate = (x: Date) =>
  `${String(x.getUTCDate()).padStart(2, "0")}/${String(x.getUTCMonth() + 1).padStart(2, "0")}/${x.getUTCFullYear()}`;

/** All teaching dates are weekdays inside a teaching term and outside any blocked event. */
export function isTeachingDate(date: Date, terms: Term[]): boolean {
  const day = date.getUTCDay();
  if (day === 0 || day === 6) return false;
  const value = date.toISOString().slice(0, 10);
  return (
    terms.some(
      (term) =>
        term.period_type === "teaching" && term.start_date <= value && term.end_date >= value,
    ) &&
    !terms.some(
      (term) =>
        term.period_type !== "teaching" && term.start_date <= value && term.end_date >= value,
    )
  );
}

/** Monday-start weeks intersecting a teaching term; individual sessions are checked separately. */
export function teachingWeeks(terms: Term[]): Week[] {
  const weeks: Week[] = [];
  const seen = new Set<number>();
  for (const t of terms
    .filter((t) => t.period_type === "teaching")
    .sort((a, b) => a.start_date.localeCompare(b.start_date))) {
    let cur = d(t.start_date);
    const end = d(t.end_date);
    const dow = cur.getUTCDay();
    cur = addDays(cur, -((dow + 6) % 7));
    while (cur <= end) {
      if (!seen.has(cur.getTime())) {
        weeks.push({
          start: cur,
          month: MONTHS[cur.getUTCMonth()] ?? "",
          weekOfMonth: Math.floor((cur.getUTCDate() - 1) / 7) + 1,
        });
        seen.add(cur.getTime());
      }
      cur = addDays(cur, 7);
    }
  }
  return weeks;
}

/** Split a week's periods into lessons: doubles first, a single for an odd period. */
export function weeklyLessons(periodsPerWeek: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < Math.floor(periodsPerWeek / 2); i++) out.push(2);
  if (periodsPerWeek % 2 === 1) out.push(1);
  return out;
}

export type Stage = { name: string; minutes: number };
/** Scale the IDDR lesson to the full meeting, including double periods. */
export function lessonStages(periods: number, periodMinutes = 40): Stage[] {
  const minutes = iddrMinutes(periods * periodMinutes);
  return STAGES.map((name, i) => ({ name, minutes: minutes[i]! }));
}

export type SchemeRow = Item & { month: string; weeks: string; startDate: Date; endDate: Date };
/** Lay content items across teaching weeks by their period counts. */
export function buildScheme(items: Item[], terms: Term[], periodsPerWeek: number): SchemeRow[] {
  const weeks = teachingWeeks(terms);
  const ppw = Math.max(1, periodsPerWeek);
  let used = 0; // periods consumed so far
  const rows: SchemeRow[] = [];
  for (const it of items) {
    const first = Math.floor(used / ppw);
    used += Math.max(1, it.periods);
    const last = Math.floor((used - 1) / ppw);
    const w1 = weeks[first];
    const w2 = weeks[Math.min(last, weeks.length - 1)];
    if (!w1 || !w2) break;
    rows.push({
      ...it,
      month: w1.month === w2.month ? w1.month : `${w1.month} - ${w2.month}`,
      weeks:
        first === last
          ? `WEEK ${w1.weekOfMonth}`
          : `WEEK ${w1.weekOfMonth} - WEEK ${w2.weekOfMonth}`,
      startDate: w1.start,
      endDate: addDays(w2.start, 4),
    });
  }
  return rows;
}

export type TeachingSlot = { day: number; start: string; periods: number };
export type Lesson = {
  no: number;
  date: Date;
  periods: number;
  item: Item;
  stages: Stage[];
  stageContent?: StageContent[];
  objective?: string;
  start?: string;
  end?: string;
};
export function endTime(start: string, minutes: number): string {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start)) return "";
  const [h, m] = start.split(":").map(Number);
  const total = (h ?? 0) * 60 + (m ?? 0) + minutes;
  if (total >= 1440) return "";
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
export function validateTimetable(
  slots: TeachingSlot[],
  periodsPerWeek: number,
  periodMinutes: number,
): string[] {
  if (!slots.length) return [];
  const errors: string[] = [];
  if (slots.reduce((sum, s) => sum + s.periods, 0) !== periodsPerWeek)
    errors.push(`Your timetable must total ${periodsPerWeek} periods per week.`);
  for (const s of slots)
    if (
      s.day < 1 ||
      s.day > 5 ||
      ![1, 2].includes(s.periods) ||
      !endTime(s.start, s.periods * periodMinutes)
    )
      errors.push("Each checked day needs a valid starting time for every lesson.");
  const sorted = [...slots].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1],
      next = sorted[i];
    if (
      prev &&
      next &&
      prev.day === next.day &&
      endTime(prev.start, prev.periods * periodMinutes) > next.start
    )
      errors.push("Lesson times on the same day must not overlap.");
  }
  return [...new Set(errors)];
}
/** Without uploaded period content, each lesson of a topic focuses on the next activities in turn, so consecutive lesson plans differ. */
export function rotateActivities(acts: string[], session: number): string[] {
  const list = [...new Set(acts.filter((a) => a.trim()))];
  if (list.length <= 2)
    return session % 2 && list.length === 2 ? [list[1] ?? "", list[0] ?? ""] : list;
  const start = (session * 2) % list.length;
  return [list[start] ?? "", list[(start + 1) % list.length] ?? ""];
}
const LESSON_DAY_OFFSETS = [0, 2, 4, 1, 3];
export function buildLessons(
  items: Item[],
  terms: Term[],
  periodsPerWeek: number,
  periodMinutes = 40,
  slots: TeachingSlot[] = [],
): Lesson[] {
  const weeks = teachingWeeks(terms);
  const sorted = [...slots].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
  const pattern = sorted.length
    ? sorted.map((s) => s.periods)
    : weeklyLessons(Math.max(1, periodsPerWeek));
  // When all five weekdays are needed, keep lesson numbers chronological.
  const days = pattern.map((_, i) => LESSON_DAY_OFFSETS[i % 5] ?? 0).sort((a, b) => a - b);
  const out: Lesson[] = [];
  let q = 0,
    offset = 0,
    session = 0;
  for (const w of weeks) {
    for (let i = 0; i < pattern.length; i++) {
      let remaining = pattern[i] ?? 1;
      const slot = sorted[i];
      const date = addDays(w.start, slot ? slot.day - 1 : (days[i] ?? 0));
      if (!isTeachingDate(date, terms)) continue; // Leave content unconsumed for the next available session.
      let timeOffset = 0;
      while (remaining > 0) {
        const item = items[q];
        if (!item) return out;
        const p = Math.min(remaining, Math.max(1, item.periods) - offset);
        const data = weeklyData(item.document_data);
        const selected = data?.periods.slice(offset, offset + p) ?? [];
        const stageNames: readonly string[] = selected[0]?.stages.map((st) => st.name) ?? STAGES;
        const stageContent = selected.length
          ? stageNames.map((name, index) => ({
              name,
              minutes: selected.reduce((sum, s) => sum + (s.stages[index]?.minutes ?? 0), 0),
              teach: [...new Set(selected.map((s) => s.stages[index]?.teach).filter(Boolean))].join(
                "\n",
              ),
              learn: [...new Set(selected.map((s) => s.stages[index]?.learn).filter(Boolean))].join(
                "\n",
              ),
              assess: [
                ...new Set(selected.map((s) => s.stages[index]?.assess).filter(Boolean)),
              ].join("\n"),
            }))
          : undefined;
        const join = (key: "activity" | "resources" | "reference" | "objective") =>
          [...new Set(selected.map((s) => s[key]).filter(Boolean))].join("\n");
        // A weekly sheet can name a different competence for each period.
        const selectedText = (value: string) =>
          [
            ...new Set(selected.map((_, i) => periodText(value, offset + i + 1)).filter(Boolean)),
          ].join("\n") || value;
        const start = slot ? endTime(slot.start, timeOffset) : "";
        out.push({
          no: out.length + 1,
          date,
          periods: p,
          item: data
            ? {
                ...item,
                main_competence: selectedText(data.lesson_main),
                specific_competence: selectedText(data.lesson_specific),
                main_activity: selectedText(data.lesson_activity),
                specific_activities: selected.map((s) => s.activity),
                resources: join("resources"),
                reference: join("reference"),
              }
            : { ...item, specific_activities: rotateActivities(item.specific_activities, session) },
          stages: stageContent ?? lessonStages(p, periodMinutes),
          ...(stageContent ? { stageContent, objective: join("objective") } : {}),
          ...(start ? { start, end: endTime(start, p * periodMinutes) } : {}),
        });
        remaining -= p;
        offset += p;
        timeOffset += p * periodMinutes;
        session++;
        if (offset >= item.periods) {
          q++;
          offset = 0;
          session = 0;
        }
      }
    }
  }
  return out;
}

/** Logbook ranges reflect actual lesson sessions, never guessed Monday/Friday boundaries. */
export function buildLogbook(items: Item[], terms: Term[], periodsPerWeek: number): SchemeRow[] {
  const lessons = buildLessons(items, terms, periodsPerWeek);
  const ranges = new Map<string, { startDate: Date; endDate: Date }>();
  for (const lesson of lessons) {
    const range = ranges.get(lesson.item.id);
    if (range) {
      if (lesson.date < range.startDate) range.startDate = lesson.date;
      if (lesson.date > range.endDate) range.endDate = lesson.date;
    } else ranges.set(lesson.item.id, { startDate: lesson.date, endDate: lesson.date });
  }
  return items.flatMap((item) => {
    const range = ranges.get(item.id);
    return range
      ? [{ ...item, ...range, month: MONTHS[range.startDate.getUTCMonth()] ?? "", weeks: "" }]
      : [];
  });
}

export type BreakRow = {
  kind: "break";
  id: string;
  name: string;
  period_type: string;
  start: string;
  end: string;
};
/** Interleave breaks and exams (public holidays get no row) before the first row that starts after them. */
export function withBreaks<R extends { startDate: Date }>(
  rows: R[],
  terms: Term[],
): (R | BreakRow)[] {
  const breaks = terms
    .filter((t) => t.period_type !== "teaching" && t.period_type !== "holiday")
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  const out: (R | BreakRow)[] = [];
  let b = 0;
  for (const r of rows) {
    while (b < breaks.length) {
      const t = breaks[b];
      if (!t || d(t.start_date) > r.startDate) break;
      out.push({
        kind: "break",
        id: `brk-${b}`,
        name: t.name,
        period_type: t.period_type,
        start: t.start_date,
        end: t.end_date,
      });
      b++;
    }
    out.push(r);
  }
  return out;
}

/** Lesson dates on the teacher's chosen weekdays (1=Mon..5=Fri); null dates when no days are chosen. */
export function lessonDates(
  lessons: { date: Date }[],
  days: number[],
  terms?: Term[],
): (Date | null)[] {
  const sorted = [...new Set(days)].filter((x) => x >= 1 && x <= 5).sort();
  if (!sorted.length) return lessons.map(() => null);
  // Each week's i-th lesson goes on the i-th chosen day (wrapping).
  let weekStart = -1,
    idx = 0;
  return lessons.map((l) => {
    const monday = addDays(l.date, -((l.date.getUTCDay() + 6) % 7)).getTime();
    if (monday !== weekStart) {
      weekStart = monday;
      idx = 0;
    }
    const day = sorted[idx % sorted.length] ?? 1;
    idx++;
    const date = addDays(new Date(monday), day - 1);
    return terms && !isTeachingDate(date, terms) ? null : date;
  });
}

/** Deterministic "present" count: 85–100% of registered, seeded so a document always shows the same numbers. */
export function presentCount(registered: number, seed: number): number {
  if (registered <= 0) return 0;
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  const frac = x - Math.floor(x);
  return Math.min(registered, Math.max(0, Math.round(registered * (0.85 + frac * 0.15))));
}

/** Drop leading numbering like "1.0", "2.3." or "(a)" from syllabus text. */

/** Remove period labels such as "P1:" or "(P2)" that uploads use to split text per period. */
export const stripPeriodLabels = (s: string) =>
  s
    .replace(/\(\s*P\d+\s*\)\s*/gi, "")
    .replace(/\bP\d+\s*[:.\-–]\s*/gi, "")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
/** Strip period labels and drop repeated lines inside one cell. */
export const uniqueLines = (s: string) =>
  [
    ...new Set(
      stripPeriodLabels(s)
        .split(/\n+|;\s*/)
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ].join("; ");

export type SchemePageSeen = Map<string, Set<string>>;
/** Compare whole entries, not words: preserve curriculum numbering and meaningful semicolons in either language. */
export function schemeCellText(text: string, field: string, seen: SchemePageSeen): string {
  let entries = seen.get(field);
  if (!entries) {
    entries = new Set();
    seen.set(field, entries);
  }
  return oneCell(stripPeriodLabels(text))
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => {
      if (!line) return false;
      const key = line
        .normalize("NFC")
        .replace(/\s+/g, " ")
        .toLowerCase()
        .replace(/[.]+$/, "")
        .trim();
      if (entries.has(key)) return false;
      entries.add(key);
      return true;
    })
    .join("; ");
}

/** In a scheme, write methods/resources/assessment only once per week: later rows of the same week with the same text are blanked. */
export function dedupeWeekly<
  R extends {
    month: string;
    weeks: string;
    methods: string;
    resources: string;
    assessment: string;
  },
>(rows: R[]): R[] {
  const weeks = new Map<string, Record<"methods" | "resources" | "assessment", Set<string>>>();
  return rows.map((r) => {
    const key = `${r.month}:${r.weeks}`;
    let seen = weeks.get(key);
    if (!seen) {
      seen = { methods: new Set(), resources: new Set(), assessment: new Set() };
      weeks.set(key, seen);
    }
    const out = { ...r };
    for (const field of ["methods", "resources", "assessment"] as const) {
      const lines = uniqueLines(r[field]).split("; ").filter(Boolean);
      out[field] = lines
        .filter((line) => {
          const normalized = line.toLowerCase().replace(/[.]+$/, "").trim();
          if (seen[field].has(normalized)) return false;
          seen[field].add(normalized);
          return true;
        })
        .join("; ");
    }
    return out;
  });
}

/** References are the subject's class-specific student book, never syllabus metadata. */
export function tieReference(
  ref: string,
  subject: string,
  klass: string,
  language: "en" | "sw" = "en",
): string {
  void ref; // Uploaded references cannot reintroduce syllabus text, wrong classes or fabricated editions.
  const words: Record<string, string> = {
    one: "Kwanza",
    two: "Pili",
    three: "Tatu",
    four: "Nne",
    five: "Tano",
    six: "Sita",
    seven: "Saba",
    "1": "Kwanza",
    "2": "Pili",
    "3": "Tatu",
    "4": "Nne",
    "5": "Tano",
    "6": "Sita",
    "7": "Saba",
  };
  const standard = klass.match(/^(?:standard|std)\s+(\w+)$/i);
  const form = klass.match(/^form\s+(\w+)$/i);
  const roman: Record<string, string> = {
    i: "Kwanza",
    ii: "Pili",
    iii: "Tatu",
    iv: "Nne",
    v: "Tano",
    vi: "Sita",
  };
  const className =
    language === "sw" && standard
      ? `Darasa la ${words[(standard[1] ?? "").toLowerCase()] ?? standard[1] ?? ""}`
      : language === "sw" && form
        ? `Kidato cha ${words[(form[1] ?? "").toLowerCase()] ?? roman[(form[1] ?? "").toLowerCase()] ?? form[1] ?? ""}`
        : klass;
  return language === "sw"
    ? `TET, ${subject}, Kitabu cha Mwanafunzi kwa ${className}`
    : `TIE, ${subject} Student's Book for ${className}`;
}

/** Removes repeated lines and sentences inside one cell or item, keeping the first occurrence and its wording. */
export function oneCell(text: string | null | undefined): string {
  const seen = new Set<string>();
  const labelled = String(text ?? "")
    .replace(/\(\s*P\d+\s*\)\s*/gi, "\n")
    .replace(/(^|\s)P\d+\s*[:.\-–]\s*/gi, "\n");
  const undashed = labelled.replace(/\s*[—–]\s*/g, " ").replace(/[ \t]{2,}/g, " ");
  return undashed
    .split(/\n+/)
    .map((line) =>
      line
        .split(/(?<=[.;!?])\s+/)
        .filter((part) => {
          const key = part
            .normalize("NFC")
            .replace(/\s+/g, " ")
            .toLowerCase()
            .replace(/[.;]+$/, "")
            .trim();
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .join(" "),
    )
    .filter(Boolean)
    .join("\n");
}

/** One clean statement per field: period labels and repeats removed, numbering stripped, distinct entries joined. */
export function cleanField(text: string | null | undefined, joiner = "; "): string {
  return [
    ...new Set(
      oneCell(text)
        .split(/\n+/)
        .map((l) => stripNumbering(l.trim()))
        .filter(Boolean),
    ),
  ].join(joiner);
}
