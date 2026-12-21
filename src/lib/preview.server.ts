import type { ComponentProps } from "react";
import type { DocumentView, DocOptions } from "@/components/docs/DocumentView";
import { PREVIEW_CONTENT_PAGES } from "./document-preview";
import { makeProgramme } from "./programme";
import type { Item } from "./schedule";
import { weeklyData } from "./weekly-workbook";

// Bound the measurement input even if the caller modifies the browser code.
// Table heights depend on fonts and wrapping. Never return all workbook fields
// or accept a client-controlled page offset or row count.
const TABLE_LIMIT = PREVIEW_CONTENT_PAGES * 9;

// Reduce the sample for dense tables. The browser still measures actual rows
// using the paid layout and rasterizes at most two interior sheets.
function sampleRows<T extends Item>(rows: T[], log: boolean) {
  let lines = 0;
  let count = 0;
  for (const row of rows.slice(0, TABLE_LIMIT)) {
    const height = Math.max(
      4,
      Math.ceil(row.main_competence.length / (log ? 26 : 18)),
      Math.ceil(row.specific_competence.length / (log ? 26 : 18)),
      Math.ceil(row.main_activity.length / (log ? 30 : 20)),
      row.specific_activities.reduce((n, a) => n + Math.ceil(a.length / (log ? 44 : 32)), 0),
      log ? 0 : Math.ceil(row.methods.length / 20),
      log ? 0 : Math.ceil(row.assessment.length / 18),
      log ? 0 : Math.ceil(row.resources.length / 22),
    );
    if (count >= 2 && lines + height > 72) break;
    lines += height;
    count++;
  }
  return rows.slice(0, count);
}

export function previewInput(props: Omit<ComponentProps<typeof DocumentView>, "locked">) {
  const { layout, header, items, periodMinutes, periodsPerWeek } = props;
  const o = props.options ?? {};
  const options: DocOptions = {
    ...(o.teaching_slots !== undefined ? { teaching_slots: o.teaching_slots } : {}),
    ...(o.teaching_days !== undefined ? { teaching_days: o.teaching_days } : {}),
    ...(o.textbook_reference !== undefined ? { textbook_reference: o.textbook_reference } : {}),
    ...(o.textbook_references !== undefined ? { textbook_references: o.textbook_references } : {}),
    ...(o.registered_girls !== undefined ? { registered_girls: o.registered_girls } : {}),
    ...(o.registered_boys !== undefined ? { registered_boys: o.registered_boys } : {}),
    ...(o.start_time !== undefined ? { start_time: o.start_time } : {}),
    ...(o.end_time !== undefined ? { end_time: o.end_time } : {}),
    ...(o.logbook_dates !== undefined ? { logbook_dates: o.logbook_dates } : {}),
  };
  const plan = makeProgramme({
    items,
    terms: props.terms,
    klass: header.klass,
    subject: header.subject,
    year: parseInt(String(header.year), 10),
    advanced: String(header.year).includes("/"),
    periodsPerWeek,
    minutes: periodMinutes,
    orientation: o.orientation_weeks ?? 0,
    slots: o.teaching_slots ?? [],
  });
  if (plan.shortage || !plan.lessons.length) throw new Error("Check the calendar and timetable.");
  const lesson = layout === "lesson_plan";
  const log = layout === "logbook";
  const scheme = !lesson && !log;
  function fields(row: Item) {
    const data = weeklyData(row.document_data);
    return {
      id: row.id,
      sequence_order: row.sequence_order,
      periods: row.periods,
      main_competence: row.main_competence,
      specific_competence: row.specific_competence,
      main_activity: row.main_activity,
      specific_activities: row.specific_activities,
      methods: scheme ? row.methods : "",
      assessment: scheme ? row.assessment : "",
      reference: log ? "" : row.reference,
      resources: log ? "" : row.resources,
      document_data:
        !log && data
          ? {
              version: 3,
              format: data.format,
              periods: [] as never[],
              learning: scheme && data.format === "legacy" ? data.learning : "",
              remarks: scheme ? data.remarks : "",
            }
          : null,
    };
  }
  const rows = lesson
    ? []
    : sampleRows(plan.rows, log).map((r) => ({
        ...fields(r),
        month: r.month,
        weeks: r.weeks,
        startDate: r.startDate,
        endDate: r.endDate,
      }));
  const lessons = lesson
    ? plan.lessons.slice(0, PREVIEW_CONTENT_PAGES).map((l) => ({ ...l, item: fields(l.item) }))
    : [];
  return {
    layout,
    header,
    periodMinutes,
    periodsPerWeek,
    options,
    language: items[0]?.language === "sw" ? ("sw" as const) : ("en" as const),
    legacy: weeklyData(items[0]?.document_data)?.format === "legacy",
    terms: plan.terms,
    programme: { rows, lessons },
    total: lesson ? plan.lessons.length : null,
    truncated: !lesson && rows.length < plan.rows.length,
  };
}
