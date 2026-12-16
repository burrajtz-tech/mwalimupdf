import type { Term } from "./schedule";

export const CALENDAR_HEADERS = ["Year", "Event", "Type", "Start Date", "End Date"] as const;
export type CalendarEvent = Term & { year: number };
export const EVENT_TYPES = ["teaching", "break", "holiday", "examination"] as const;
const text = (value: unknown) => String(value ?? "").trim();
function dateText(value: unknown, date1904: boolean): string {
  // Excel calendar dates are day numbers. Reading them as local midnight and
  // then converting to UTC can move the date back a day in East Africa.
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 1 || value > 2958465) return "";
    const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
    const date = new Date(epoch + Math.floor(value) * 86400000);
    if (date.getUTCFullYear() > 9999) return "";
    return date.toISOString().slice(0, 10);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime()))
    return value.toISOString().slice(0, 10);
  const s = text(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
  const date = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === s ? s : "";
}
export function calendarRows(events: CalendarEvent[]): unknown[][] {
  return [
    [...CALENDAR_HEADERS],
    ...events.map((event) => [
      event.year,
      event.name,
      event.period_type,
      event.start_date,
      event.end_date,
    ]),
  ];
}
export const calendarEventKey = (event: CalendarEvent) =>
  `${event.year}:${event.name.trim().replace(/\s+/g, " ").toLowerCase()}:${event.period_type}`;
export function parseCalendarRows(
  rows: unknown[][],
  date1904 = false,
): { events: CalendarEvent[]; errors: string[] } {
  const errors: string[] = [],
    events: CalendarEvent[] = [];
  if (
    CALENDAR_HEADERS.some(
      (header, index) => text(rows[0]?.[index]).toLowerCase() !== header.toLowerCase(),
    )
  ) {
    return { events, errors: ["Use the Events worksheet with the original five column headers."] };
  }
  const seen = new Set<string>();
  rows.slice(1).forEach((row, index) => {
    if (!row.some((value) => text(value))) return;
    const year = Number(row[0]),
      name = text(row[1]),
      period_type = text(row[2]).toLowerCase();
    const start_date = dateText(row[3], date1904),
      end_date = dateText(row[4], date1904);
    const event = { year, name, period_type, start_date, end_date };
    if (
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100 ||
      !name ||
      !EVENT_TYPES.some((type) => type === period_type) ||
      !start_date ||
      !end_date ||
      start_date > end_date ||
      Number(start_date.slice(0, 4)) !== year
    ) {
      errors.push(
        `Row ${index + 2}: enter a year, event name, valid type and dates (YYYY-MM-DD); the start must be in that year and not after the end.`,
      );
      return;
    }
    const key = calendarEventKey(event);
    if (seen.has(key)) {
      errors.push(`Row ${index + 2}: duplicate event name and type in ${year}.`);
      return;
    }
    seen.add(key);
    events.push(event);
  });
  if (!events.length && !errors.length) errors.push("Fill at least one event.");
  return { events, errors };
}
/** Match saved events by year/name/type so revised dates update rather than duplicate them. */
export function mergeCalendarEvents(
  events: CalendarEvent[],
  existing: (CalendarEvent & { id: string })[],
  newId: () => string,
) {
  const ids = new Map(existing.map((event) => [calendarEventKey(event), event.id]));
  return events.map((event) => ({ ...event, id: ids.get(calendarEventKey(event)) ?? newId() }));
}
