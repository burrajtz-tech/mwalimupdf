export const TEMPLATE_HEADERS = [
  "Main Competence",
  "Specific Competence",
  "Main Activity",
  "Specific Activities",
  "Periods",
  "Reference",
  "Methods",
  "Resources",
  "Assessment",
] as const;
export type ImportRow = {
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
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/** Validate spreadsheet rows (objects keyed by header). Rows without a Main Activity are errors. */
export function parseContentRows(raw: Record<string, unknown>[]): {
  rows: ImportRow[];
  errors: string[];
} {
  const rows: ImportRow[] = [];
  const errors: string[] = [];
  let lastMain = "",
    lastSpecific = "";
  raw.forEach((r, i) => {
    const get = (h: string) => {
      const k = Object.keys(r).find((key) => norm(key) === norm(h));
      return k ? String(r[k] ?? "").trim() : "";
    };
    const line = i + 2;
    const mainActivity = get("Main Activity");
    if (!mainActivity) {
      errors.push(`Row ${line}: Main Activity is empty`);
      return;
    }
    const periods = Number(get("Periods"));
    if (!Number.isInteger(periods) || periods < 1) {
      errors.push(`Row ${line}: Periods must be a whole number above 0`);
      return;
    }
    // Merged cells in Excel leave competence blank on continuation rows: carry the last value down.
    lastMain = get("Main Competence") || lastMain;
    lastSpecific = get("Specific Competence") || lastSpecific;
    if (!lastMain) {
      errors.push(`Row ${line}: Main Competence is empty`);
      return;
    }
    rows.push({
      sequence_order: rows.length + 1,
      main_competence: lastMain,
      specific_competence: lastSpecific,
      main_activity: mainActivity,
      specific_activities: get("Specific Activities")
        .split(/[;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean),
      periods,
      reference: get("Reference"),
      methods: get("Methods"),
      resources: get("Resources"),
      assessment: get("Assessment"),
    });
  });
  return { rows, errors };
}
