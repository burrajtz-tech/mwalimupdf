import { STAGES, iddrMinutes } from "./iddr.ts";
import { stageText } from "./lesson-defaults.ts";
import type { ImportRow } from "./content-import";

export const SYLLABUS_HEADERS = [
  "Main competence",
  "Specific competence",
  "Learning activity",
  "Suggested methods",
  "Assessment criteria",
  "Suggested resources",
  "TIE periods",
  "Planned periods",
  "PDF page",
] as const;

export const WEEKLY_HEADERS = [
  "Main Competence",
  "Specific Competence",
  "Learning Activities",
  "Specific Activities",
  "References",
  "Teaching and Learning Methods",
  "Teaching and Learning Resources",
  "Assessment Tools",
  "Remarks",
  "Main Competence",
  "Specific Competence",
  "Main Activity",
  "Specific Activities",
  "Teaching and Learning Resources",
  "References",
  "Competence Development",
  "Time (Minutes)",
  "Introduction Teaching Activities",
  "Introduction Learning Activities",
  "Introduction Assessment",
  "Competence Development Teaching Activities",
  "Competence Development Learning Activities",
  "Competence Development Assessment",
  "Design Teaching Activities",
  "Design Learning Activities",
  "Design Assessment",
  "Realization Teaching Activities",
  "Realization Learning Activities",
  "Realization Assessment",
  "Remarks",
] as const;
export { STAGES };
/** Candidate classes (Form IV, Darasa la Saba / Standard VII) use the legacy NECTA-era layout. */
export const CANDIDATE_HEADERS = [
  "Main Competence",
  "General Objective",
  "Main Topic",
  "Sub-Topic",
  "Teaching Activities",
  "Learning Activities",
  "Teaching and Learning Resources",
  "References",
  "Assessment Tools",
  "Remarks",
  "Specific Objectives",
  "Introduction Teaching Activities",
  "Introduction Learning Activities",
  "Introduction Assessment",
  "New Knowledge Teaching Activities",
  "New Knowledge Learning Activities",
  "New Knowledge Assessment",
  "Reinforcement Teaching Activities",
  "Reinforcement Learning Activities",
  "Reinforcement Assessment",
  "Reflection Teaching Activities",
  "Reflection Learning Activities",
  "Reflection Assessment",
  "Consolidation Teaching Activities",
  "Consolidation Learning Activities",
  "Consolidation Assessment",
  "Lesson Remarks",
] as const;
export const LEGACY_STAGES = [
  "Introduction",
  "New Knowledge",
  "Reinforcement",
  "Reflection",
  "Consolidation",
] as const;
const LEGACY_SPLIT = [5, 15, 10, 5, 5];
/** Legacy stage minutes for one period: 5/15/10/5/5 of 40, scaled to other period lengths and summing exactly. */
export function legacyMinutes(total: number): number[] {
  const out = LEGACY_SPLIT.map((m) => Math.max(1, Math.round((m * total) / 40)));
  out[1] = (out[1] ?? 0) + total - out.reduce((a, b) => a + b, 0);
  return out;
}
export function isCandidateClass(name: string) {
  return /\b(form|kidato)\s*(iv|4|four|cha\s+(nne|4))\b|\bdarasa\s+(la\s+)?(saba|7|vii)\b|\b(standard|std)\s*(vii|7|seven)\b/i.test(
    name,
  );
}
export type DocumentLanguage = "en" | "sw";
export type StageContent = {
  name: string;
  minutes: number;
  teach: string;
  learn: string;
  assess: string;
};
export type PeriodContent = {
  activity: string;
  resources: string;
  reference: string;
  objective: string;
  stages: StageContent[];
};
export type WeeklyData = {
  version: number;
  remarks: string;
  lesson_remarks: string;
  syllabus?: { source: string; page: string; groupPeriods: number | null };
  lesson_main: string;
  lesson_specific: string;
  lesson_activity: string;
  format?: "legacy";
  learning?: string;
  periods: PeriodContent[];
};
export type WorkbookClass = { id: string; name: string };
export type WorkbookRow = ImportRow & { document_data: WeeklyData };
export type ClassImport = {
  class_id: string;
  class_name: string;
  periods_per_week: number;
  period_minutes: number;
  language: DocumentLanguage;
  rows: WorkbookRow[];
};
export type WorkbookImport = {
  classes: ClassImport[];
  metadata: Record<string, string>;
  errors: string[];
  warnings: string[];
};
export type SheetCells = Record<string, unknown[][]>;
const str = (v: unknown) => String(v ?? "").trim();
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const roman: Record<string, string> = {
  one: "i",
  two: "ii",
  three: "iii",
  four: "iv",
  five: "v",
  six: "vi",
  seven: "vii",
};
export function worksheetName(name: string) {
  return name
    .replace(/\b(One|Two|Three|Four|Five|Six|Seven)\b/gi, (word) =>
      (roman[word.toLowerCase()] ?? word).toUpperCase(),
    )
    .toUpperCase();
}
export function periodText(text: string, period: number): string {
  if (!/\bP\d+\s*[:.]/i.test(text)) return text;
  const matches = [...text.matchAll(/\bP(\d+)\s*[:.]\s*([\s\S]*?)(?=\bP\d+\s*[:.]|$)/gi)];
  return matches.find((m) => Number(m[1]) === period)?.[2]?.trim() ?? "";
}
export function detectLanguage(text: string): DocumentLanguage {
  return /\b(umahiri|mwanafunzi|wanafunzi|mwalimu|shughuli|kubaini|kueleza|ufundishaji|ujifunzaji|mahsusi|kujifunza|kujadili)\b/i.test(
    text,
  )
    ? "sw"
    : "en";
}
export function weeklyData(value: unknown): WeeklyData | null {
  if (
    !value ||
    typeof value !== "object" ||
    !("version" in value) ||
    value.version !== 3 ||
    !("periods" in value) ||
    !Array.isArray(value.periods)
  )
    return null;
  return value as WeeklyData;
}
export function syllabusData(value: unknown) {
  const d = value as WeeklyData | null;
  return d?.version === 4 ? d.syllabus : undefined;
}
export function parseWeeklyWorkbook(
  sheets: SheetCells,
  subjectName: string,
  registered: WorkbookClass[],
): WorkbookImport {
  const result: WorkbookImport = { classes: [], metadata: {}, errors: [], warnings: [] };
  const infoName = Object.keys(sheets).find((n) => ["info", "starthere"].includes(norm(n)));
  const info = infoName ? (sheets[infoName] ?? []) : [];
  if (!infoName) result.errors.push("Missing START.HERE or INFO settings worksheet.");
  const config = new Map<string, { periods: number; minutes: number; language: string }>();
  const sources = new Map<string, string>();
  let inClasses = false;
  for (const row of info) {
    const key = str(row[0]);
    if (norm(key) === "classworksheet") {
      inClasses = true;
      continue;
    }
    if (inClasses && key) sources.set(norm(worksheetName(key)), str(row[4]));
    if (inClasses && key)
      config.set(norm(worksheetName(key)), {
        periods: Number(row[1]),
        minutes: Number(row[2]),
        language: str(row[3]).toLowerCase(),
      });
    else if (key && norm(key) !== "field") result.metadata[norm(key)] = str(row[1]);
  }
  const declared = result.metadata["subjectname"];
  if (declared && norm(declared) !== norm(subjectName))
    result.errors.push(`Workbook is for ${declared}, not ${subjectName}.`);
  const names = new Map(registered.map((c) => [norm(worksheetName(c.name)), c]));
  for (const [name, cells] of Object.entries(sheets)) {
    if (name === infoName) continue;
    // Standardized workbooks include empty sheets for the other school levels.
    const standardized = WEEKLY_HEADERS.filter((_, i) => i !== 15).every((h, i) => {
      const prefix = i < 9 ? "SOW " : i < 16 ? "LP " : "";
      return norm(str(cells[0]?.[i])) === norm(prefix + h);
    });
    if (standardized && !cells.slice(1).some((row) => row.some((v) => str(v)))) continue;
    const cl = names.get(norm(worksheetName(name)));
    if (!cl) {
      result.errors.push(`${name}: worksheet is not a registered class.`);
      continue;
    }
    const body = cells
      .slice(1)
      .map((row, i) => ({ row, line: i + 2 }))
      .filter(({ row }) => row.some((v) => str(v)));
    if (!body.length) {
      result.warnings.push(`${name}: blank worksheet; existing content is kept.`);
      continue;
    }
    const legacy = CANDIDATE_HEADERS.every((h, i) => norm(str(cells[0]?.[i])) === norm(h));
    const syllabus = SYLLABUS_HEADERS.every((h, i) => norm(str(cells[0]?.[i])) === norm(h));
    if (legacy && !isCandidateClass(cl.name)) {
      result.errors.push(`${name}: the candidate template is only for Form IV and Darasa la Saba.`);
      continue;
    }
    if (
      !standardized &&
      !syllabus &&
      !legacy &&
      WEEKLY_HEADERS.some((h, i) => norm(str(cells[0]?.[i])) !== norm(h))
    ) {
      result.errors.push(
        `${name}: expected the standardized 29-column or original 30-column template headers or the syllabus activity headers in their original order.`,
      );
      continue;
    }
    const cfg = config.get(norm(worksheetName(name)));
    if (
      !cfg ||
      !Number.isInteger(cfg.periods) ||
      cfg.periods < 1 ||
      cfg.periods > 40 ||
      !Number.isInteger(cfg.minutes) ||
      cfg.minutes < 1 ||
      cfg.minutes > 120
    ) {
      result.errors.push(
        `${name}: fill valid Periods per Week and Minutes per Period in ${infoName ?? "START.HERE"}.`,
      );
      continue;
    }
    const languageSetting = cfg.language || result.metadata["documentlanguage"] || "";
    const language: DocumentLanguage = /^(sw|kiswahili|swahili)$/.test(languageSetting)
      ? "sw"
      : /^(en|english)$/.test(languageSetting)
        ? "en"
        : detectLanguage(body.map(({ row }) => row.map(str).join(" ")).join(" "));
    let main = "",
      specific = "",
      lessonMain = "",
      lessonSpecific = "";
    const rows: WorkbookRow[] = [];
    if (syllabus) {
      const source = sources.get(norm(worksheetName(name))) ?? "";
      if (!source) result.errors.push(name + ": add the syllabus source in START.HERE column E.");
      const seen = new Set<string>();
      let groupTotal = 0,
        allocated = 0,
        groupLine = 0;
      const checkTotal = () => {
        if (groupTotal && allocated !== groupTotal)
          result.errors.push(
            name +
              ", row " +
              groupLine +
              ": the planned periods in this group must add up to " +
              groupTotal +
              ".",
          );
      };
      for (const { row, line } of body) {
        const get = (i: number) => str(row[i]);
        if (get(0) && get(0) !== main) specific = "";
        main = get(0) || main;
        specific = get(1) || specific;
        const activity = get(2),
          page = get(8),
          periods = Number(get(7));
        if (get(6)) {
          checkTotal();
          groupTotal = Number(get(6));
          allocated = 0;
          groupLine = line;
        }
        const key = [main, specific, activity]
          .join("|")
          .normalize("NFC")
          .replace(/\s+/g, " ")
          .toLowerCase();
        if (seen.has(key))
          result.errors.push(name + ", row " + line + ": duplicate syllabus activity.");
        seen.add(key);
        if (
          !main ||
          !specific ||
          !activity ||
          !page ||
          !Number.isInteger(periods) ||
          periods < 1 ||
          !Number.isInteger(groupTotal) ||
          groupTotal < 1 ||
          groupTotal > 2000
        ) {
          result.errors.push(
            name +
              ", row " +
              line +
              ": check competences, activity, PDF page and period allocations.",
          );
          continue;
        }
        allocated += periods;
        rows.push({
          sequence_order: rows.length + 1,
          main_competence: main,
          specific_competence: specific,
          main_activity: activity,
          specific_activities: [],
          periods,
          methods: get(3),
          assessment: get(4),
          resources: get(5),
          reference: "TIE, " + subjectName + ", " + cl.name + ", PDF p. " + page,
          document_data: {
            version: 4,
            syllabus: { source, page, groupPeriods: get(6) ? groupTotal : null },
            remarks: "",
            lesson_remarks: "",
            lesson_main: "",
            lesson_specific: "",
            lesson_activity: "",
            periods: [],
          },
        });
      }
      checkTotal();
      result.classes.push({
        class_id: cl.id,
        class_name: cl.name,
        periods_per_week: cfg.periods,
        period_minutes: cfg.minutes,
        language,
        rows,
      });
      continue;
    }
    if (legacy) {
      const split = legacyMinutes(cfg.minutes);
      let topic = "";
      for (const { row, line } of body) {
        const get = (i: number) => str(row[i]);
        main = get(0) || main;
        specific = get(1) || specific;
        topic = get(2) || topic;
        if (!main || !topic || !get(3)) {
          result.errors.push(
            `${name}, row ${line}: competence, main topic and sub-topic are required.`,
          );
          continue;
        }
        const periods: PeriodContent[] = [];
        for (let p = 1; p <= cfg.periods; p++) {
          const stages: StageContent[] = LEGACY_STAGES.map((stage, i) => {
            const teach = periodText(get(11 + i * 3), p),
              learn = periodText(get(12 + i * 3), p),
              assess = periodText(get(13 + i * 3), p);
            if (!teach || !learn || !assess)
              result.errors.push(
                `${name}, row ${line}, P${p}: ${stage} needs teaching, learning and assessment.`,
              );
            return { name: stage, minutes: split[i] ?? 0, teach, learn, assess };
          });
          periods.push({
            activity: periodText(get(3), p),
            resources: periodText(get(6), p),
            reference: periodText(get(7), p),
            objective: periodText(get(10), p),
            stages,
          });
        }
        rows.push({
          sequence_order: rows.length + 1,
          main_competence: main,
          specific_competence: specific,
          main_activity: topic,
          specific_activities: get(3).split(/\n+/).filter(Boolean),
          periods: cfg.periods,
          reference: get(7),
          methods: get(4),
          resources: get(6),
          assessment: get(8),
          document_data: {
            version: 3,
            format: "legacy",
            learning: get(5),
            remarks: get(9),
            lesson_remarks: get(26),
            lesson_main: main,
            lesson_specific: specific,
            lesson_activity: topic,
            periods,
          },
        });
      }
      result.classes.push({
        class_id: cl.id,
        class_name: cl.name,
        periods_per_week: cfg.periods,
        period_minutes: cfg.minutes,
        language,
        rows,
      });
      continue;
    }
    for (const { row, line } of body) {
      // LP Time follows References directly in the 29-column workbook.
      const get = (i: number) =>
        standardized && i === 15 ? "" : str(row[standardized && i > 15 ? i - 1 : i]);
      main = get(0) || main;
      specific = get(1) || specific;
      lessonMain = get(9) || lessonMain || main;
      lessonSpecific = get(10) || lessonSpecific || specific;
      if (!main || !get(2) || !get(3)) {
        result.errors.push(
          `${name}, row ${line}: main competence, learning activities and specific activities are required.`,
        );
        continue;
      }
      const periods: PeriodContent[] = [];
      for (let p = 1; p <= cfg.periods; p++) {
        const activity = periodText(get(12) || get(3), p);
        if (!activity) result.errors.push(`${name}, row ${line}: missing P${p} specific activity.`);
        const timing = periodText(get(16), p);
        const stages: StageContent[] = STAGES.map((stage, i) => {
          const pattern = new RegExp(
            `${stage.replace("Realization", "Reali[sz]ation")}\\s+(\\d+)`,
            "i",
          );
          const minutes = Number(timing.match(pattern)?.[1] ?? 0);
          const teach = periodText(get(17 + i * 3), p),
            learn = periodText(get(18 + i * 3), p),
            assess = periodText(get(19 + i * 3), p);
          if (!teach || !learn || !assess || minutes < 1)
            result.errors.push(
              `${name}, row ${line}, P${p}: ${stage} needs teaching, learning, assessment and minutes.`,
            );
          return { name: stage, minutes, teach, learn, assess };
        });
        if (stages.reduce((sum, s) => sum + s.minutes, 0) !== cfg.minutes)
          result.errors.push(
            `${name}, row ${line}, P${p}: stage minutes must total ${cfg.minutes}.`,
          );
        periods.push({
          activity,
          resources: periodText(get(13) || get(6), p),
          reference: periodText(get(14) || get(4), p),
          objective: periodText(get(15), p),
          stages,
        });
      }
      rows.push({
        sequence_order: rows.length + 1,
        main_competence: main,
        specific_competence: specific,
        main_activity: get(2),
        specific_activities: get(3).split(/\n+/).filter(Boolean),
        periods: cfg.periods,
        reference: get(4),
        methods: get(5),
        resources: get(6),
        assessment: get(7),
        document_data: {
          version: 3,
          remarks: get(8),
          lesson_remarks: get(29),
          lesson_main: lessonMain,
          lesson_specific: lessonSpecific,
          lesson_activity: get(11) || get(2),
          periods,
        },
      });
    }
    result.classes.push({
      class_id: cl.id,
      class_name: cl.name,
      periods_per_week: cfg.periods,
      period_minutes: cfg.minutes,
      language,
      rows,
    });
  }
  for (const cl of registered)
    if (
      !Object.keys(sheets).some(
        (name) => norm(worksheetName(name)) === norm(worksheetName(cl.name)),
      )
    )
      result.warnings.push(`${cl.name}: missing worksheet; existing content is kept.`);
  if (!result.classes.length) result.errors.push("No filled class worksheets to publish.");
  return result;
}
export function templateSheets(
  subject: { name: string; code: string | null },
  classes: WorkbookClass[],
  configs: { class_id: string; periods_per_week: number; period_minutes: number }[],
): SheetCells {
  const info: unknown[][] = [
    ["Field", "Value"],
    ["Schema Version", "3.0"],
    ["Subject Name", subject.name],
    ["Subject Code", subject.code ?? ""],
    ["Syllabus Edition", ""],
    ["Syllabus Title", ""],
    ["Syllabus URL or Filename", ""],
    ["Document Language", ""],
    ["Class Worksheet", "Periods per Week", "Minutes per Period", "Document Language"],
  ];
  for (const c of classes) {
    const cfg = configs.find((p) => p.class_id === c.id);
    info.push([worksheetName(c.name), cfg?.periods_per_week ?? "", cfg?.period_minutes ?? 40, ""]);
  }
  return {
    "START.HERE": info,
    ...Object.fromEntries(
      classes.map((c) => [
        worksheetName(c.name),
        [[...(isCandidateClass(c.name) ? CANDIDATE_HEADERS : WEEKLY_HEADERS)]],
      ]),
    ),
  };
}
type StoredItem = ImportRow & { class_id: string; language: string; document_data: unknown };

// Older records span a topic, while the upload format requires one row per
// week. Expand complete weeks with the same stages used in the lesson viewer.
function weeklyRows(rows: StoredItem[], count: number, minutes: number): StoredItem[] {
  return rows.flatMap((row) => {
    if (weeklyData(row.document_data) || !count || minutes < 4 || row.periods % count !== 0)
      return [row];
    const split = iddrMinutes(minutes);
    return Array.from({ length: row.periods / count }, (_, week) => {
      const periods = Array.from({ length: count }, (_, p) => {
        const activity =
          row.specific_activities[(week * count + p) % row.specific_activities.length] ||
          row.main_activity;
        const text = stageText({ ...row, specific_activities: [activity] }, row.language);
        return {
          activity,
          resources: row.resources,
          reference: row.reference,
          objective: row.specific_competence,
          stages: STAGES.map((name, i) => ({ name, minutes: split[i], ...text[name] })),
        };
      });
      return {
        ...row,
        periods: count,
        document_data: {
          version: 3,
          lesson_main: row.main_competence,
          lesson_specific: row.specific_competence,
          lesson_activity: row.main_activity,
          periods,
        },
      };
    });
  });
}
const joinPeriods = (periods: PeriodContent[], pick: (p: PeriodContent) => string) =>
  periods.map((p, i) => `P${i + 1}: ${pick(p)}`).join("\n");
/** Rebuilds a re-uploadable 30-column workbook from published content, for reference and correction. */
export function contentSheets(
  subject: { name: string; code: string | null },
  classes: WorkbookClass[],
  configs: { class_id: string; periods_per_week: number; period_minutes: number }[],
  items: StoredItem[],
): SheetCells {
  const sheets = templateSheets(subject, classes, configs);
  const info = sheets["START.HERE"] ?? [];
  for (const c of classes) {
    const rows = items
      .filter((r) => r.class_id === c.id)
      .sort((a, b) => a.sequence_order - b.sequence_order);
    const infoRow = info.find((r) => r[0] === worksheetName(c.name));
    if (infoRow && rows[0]) {
      infoRow[1] ||= weeklyData(rows[0].document_data)?.periods.length || 4;
      infoRow[3] = rows[0].language;
    }
    const sheet = sheets[worksheetName(c.name)];
    if (!sheet) continue;
    const source = syllabusData(rows[0]?.document_data);
    if (source && rows.every((r) => syllabusData(r.document_data))) {
      if (info[1]) info[1][1] = "4.0";
      if (info[8]) info[8][4] = "Syllabus PDF";
      if (infoRow) infoRow[4] = source.source;
      sheet[0] = [...SYLLABUS_HEADERS];
      rows.forEach((r, i) => {
        const data = syllabusData(r.document_data);
        const same = rows[i - 1]?.main_competence === r.main_competence;
        sheet.push([
          same ? "" : r.main_competence,
          same && rows[i - 1]?.specific_competence === r.specific_competence
            ? ""
            : r.specific_competence,
          r.main_activity,
          r.methods,
          r.assessment,
          r.resources,
          data?.groupPeriods ?? "",
          r.periods,
          data?.page ?? "",
        ]);
      });
      continue;
    }
    // Download in the format the content was uploaded in, so CBC rows stored for a candidate class stay CBC.
    const legacyRows = rows.some((r) => weeklyData(r.document_data)?.format === "legacy");
    if (rows.length) sheet[0] = [...(legacyRows ? CANDIDATE_HEADERS : WEEKLY_HEADERS)];
    const weekly = legacyRows ? rows : weeklyRows(rows, Number(infoRow?.[1]), Number(infoRow?.[2]));
    for (const r of weekly) {
      const d = weeklyData(r.document_data);
      const ps = d?.periods ?? [];
      const per = (pick: (p: PeriodContent) => string) => (ps.length ? joinPeriods(ps, pick) : "");
      if (legacyRows) {
        sheet.push([
          r.main_competence,
          r.specific_competence,
          r.main_activity,
          ps.length ? per((p) => p.activity) : r.specific_activities.join("\n"),
          r.methods,
          d?.learning ?? "",
          r.resources,
          r.reference,
          r.assessment,
          d?.remarks ?? "",
          per((p) => p.objective),
          ...[0, 1, 2, 3, 4].flatMap((i) =>
            (["teach", "learn", "assess"] as const).map((k) => per((p) => p.stages[i]?.[k] ?? "")),
          ),
          d?.lesson_remarks ?? "",
        ]);
        continue;
      }
      sheet.push([
        r.main_competence,
        r.specific_competence,
        r.main_activity,
        ps.length ? per((p) => p.activity) : r.specific_activities.join("\n"),
        r.reference,
        r.methods,
        r.resources,
        r.assessment,
        d?.remarks ?? "",
        d?.lesson_main ?? r.main_competence,
        d?.lesson_specific ?? r.specific_competence,
        d?.lesson_activity ?? r.main_activity,
        per((p) => p.activity),
        per((p) => p.resources),
        per((p) => p.reference),
        per((p) => p.objective),
        per((p) =>
          p.stages
            .map((s) => `${s.name.replace("development", "Development")} ${s.minutes}`)
            .join("; "),
        ),
        ...[0, 1, 2, 3].flatMap((i) =>
          (["teach", "learn", "assess"] as const).map((k) => per((p) => p.stages[i]?.[k] ?? "")),
        ),
        d?.lesson_remarks ?? "",
      ]);
    }
  }
  return sheets;
}
