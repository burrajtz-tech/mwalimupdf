import type { Item } from "./schedule";
import { periodText, weeklyData } from "./weekly-workbook";

// Semicolons inside a list of examples belong to the surrounding activity.
function parts(text: string) {
  const values: string[] = [];
  let depth = 0,
    start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "(" || c === "[") depth++;
    if (c === ")" || c === "]") depth = Math.max(0, depth - 1);
    if (depth === 0 && (c === ";" || c === "\n")) {
      values.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  values.push(text.slice(start).trim());
  return values.filter(Boolean);
}
const key = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const unique = (values: string[]) => [...new Set(values.map((v) => v.trim()).filter(Boolean))];

// Weekly imports sometimes have a compiled heading but distinct per-period tasks.
// Use explicit period labels first, then a unique title or distinctive word match.
// Never divide a week evenly just because its title has several clauses.
function matchTitle(titles: string[], task: string) {
  const text = key(task);
  const exact = titles.findIndex((t) => key(t) === text);
  if (exact >= 0) return exact;
  const matches = titles
    .map((t) => key(t))
    .map((t) => text.startsWith(t + " ") || text.includes(" " + t + " "));
  if (matches.filter(Boolean).length === 1) return matches.indexOf(true);
  // Shared instructional verbs are weak evidence. Match subject words instead.
  const words = new Set(text.split(" ").slice(1));
  const sets = titles.map(
    (t) =>
      new Set(
        key(t)
          .split(" ")
          .slice(1)
          .filter((w) => w.length >= 4),
      ),
  );
  const hits = sets.map((set, i) =>
    [...set].some((w) => words.has(w) && !sets.some((other, j) => i !== j && other.has(w))),
  );
  return hits.filter(Boolean).length === 1 ? hits.indexOf(true) : -1;
}

type Segment = { item: Item; periodLabel: boolean };
function slices(row: Item): Segment[] {
  const data = weeklyData(row.document_data);
  const whole = [{ item: row, periodLabel: false }];
  if (!data || data.periods.length !== row.periods || row.periods < 2) return whole;
  const heading = data.lesson_activity || row.main_activity;
  const numbered = /\bP\d+\s*[:.]/i.test(heading);
  const titles = parts(row.main_activity);
  const labelled = (s: string) => /\bP\d+\s*[:.]/i.test(s);
  if (
    !numbered &&
    titles.length < 2 &&
    !labelled(data.lesson_specific) &&
    !labelled(data.lesson_main)
  )
    return whole;
  const labels = data.periods.map((p, i) => {
    const task = p.activity.trim();
    const index = numbered ? -1 : titles.length === 1 ? 0 : matchTitle(titles, task);
    const title = numbered ? periodText(heading, i + 1) : titles[index];
    const competence = (value: string, fallback: string) => {
      const v = value || fallback;
      if (labelled(v)) return periodText(v, i + 1) || fallback;
      const list = parts(v);
      return index >= 0 && list.length === titles.length ? list[index]! : v;
    };
    return {
      title: title || task || row.main_activity,
      periodLabel: !title,
      main: competence(data.lesson_main, row.main_competence),
      specific: competence(data.lesson_specific, row.specific_competence),
    };
  });
  const result: Segment[] = [];
  for (let start = 0; start < labels.length;) {
    const l = labels[start]!;
    let end = start + 1;
    while (
      end < labels.length &&
      labels[end]!.title === l.title &&
      labels[end]!.main === l.main &&
      labels[end]!.specific === l.specific
    )
      end++;
    const periods = data.periods.slice(start, end);
    const field = (s: string) =>
      unique(periods.map((_, i) => periodText(s, start + i + 1))).join("\n");
    result.push({
      periodLabel: l.periodLabel,
      item: {
        ...row,
        id: row.id + ":" + start,
        periods: periods.length,
        main_activity: l.title,
        main_competence: l.main,
        specific_competence: l.specific,
        specific_activities: unique(periods.map((p) => p.activity)),
        methods: field(row.methods),
        assessment: field(row.assessment),
        resources: field(row.resources),
        reference: field(row.reference),
        document_data: {
          ...data,
          lesson_main: l.main,
          lesson_specific: l.specific,
          lesson_activity: l.title,
          periods,
          remarks: field(data.remarks || ""),
          lesson_remarks: field(data.lesson_remarks || ""),
          learning: field(data.learning || ""),
        },
      },
    });
    start = end;
  }
  return result;
}

export function activityGroups(items: Item[]) {
  const groups: { id: string; rows: Item[]; periodLabel: boolean }[] = [];
  for (const { item, periodLabel } of items.flatMap(slices)) {
    const prev = groups.at(-1),
      first = prev?.rows[0];
    if (
      prev &&
      first &&
      weeklyData(item.document_data) &&
      weeklyData(first.document_data) &&
      prev.periodLabel === periodLabel &&
      first.main_competence === item.main_competence &&
      first.specific_competence === item.specific_competence &&
      first.main_activity === item.main_activity
    )
      prev.rows.push(item);
    else groups.push({ id: item.id, rows: [item], periodLabel });
  }
  return groups;
}

export function describeActivities(groups: ReturnType<typeof activityGroups>) {
  return groups.map(({ id, rows, periodLabel }) => {
    const first = rows[0]!;
    const details = unique(
      rows.flatMap((r) => {
        const data = weeklyData(r.document_data);
        return data?.periods.length ? data.periods.map((p) => p.activity) : r.specific_activities;
      }),
    );
    return {
      id,
      periodLabel,
      main_activity: first.main_activity,
      specific_competence: first.specific_competence,
      main_competence: first.main_competence,
      periods: rows.reduce((sum, r) => sum + r.periods, 0),
      details,
      shared: parts(first.main_activity).length > 1,
    };
  });
}
export type ActivitySummary = ReturnType<typeof describeActivities>[number];

// The saved selection contains stable source row IDs and optional period offsets.
// Earlier orders use the original UUID array and never enter this path.
export function orderedActivities(items: Item[], picked: string[]) {
  const remaining = new Map(activityGroups(items).map((g) => [g.id, g.rows]));
  const out: Item[] = [];
  for (const id of picked) {
    const rows = remaining.get(id);
    if (rows) {
      out.push(...rows);
      remaining.delete(id);
    }
  }
  return out.concat(...remaining.values());
}
