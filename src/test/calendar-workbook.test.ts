import { describe, expect, it } from "vitest";
import {
  CALENDAR_HEADERS,
  calendarRows,
  mergeCalendarEvents,
  parseCalendarRows,
} from "@/lib/calendar-workbook";

const event = {
  year: 2027,
  name: "Mapinduzi Day",
  period_type: "holiday",
  start_date: "2027-01-12",
  end_date: "2027-01-12",
};
describe("calendar workbook", () => {
  it("round trips a binary Excel file through the admin spreadsheet parser", async () => {
    const XLSX = await import("xlsx");
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(calendarRows([event])), "Events");
    const file = XLSX.write(book, { type: "array", bookType: "xlsx" });
    const sheet = XLSX.read(file, { cellDates: false }).Sheets["Events"]!;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "", raw: true });
    expect(parseCalendarRows(rows)).toEqual({ events: [event], errors: [] });
  });
  it("keeps civil dates in both Excel date systems, including 1 January", () => {
    for (const date1904 of [false, true]) {
      const start = 46388 - (date1904 ? 1462 : 0);
      const rows = [[...CALENDAR_HEADERS], [2027, "January", "break", start, start + 9.0001]];
      expect(parseCalendarRows(rows, date1904)).toEqual({
        events: [
          {
            year: 2027,
            name: "January",
            period_type: "break",
            start_date: "2027-01-01",
            end_date: "2027-01-10",
          },
        ],
        errors: [],
      });
    }
  });
  it("exports and imports saved 2027 holiday events without changing dates", () => {
    expect(parseCalendarRows(calendarRows([event]))).toEqual({ events: [event], errors: [] });
  });
  it("supports actual Excel date cells", () => {
    const parsed = parseCalendarRows([
      [...CALENDAR_HEADERS],
      [
        2027,
        "Mapinduzi Day",
        "holiday",
        new Date("2027-01-12T00:00:00Z"),
        new Date("2027-01-12T00:00:00Z"),
      ],
    ]);
    expect(parsed.events).toEqual([event]);
  });
  it("rejects nonexistent dates, reversed ranges and mismatched years", () => {
    for (const [year, start, end] of [
      [2027, "2027-02-30", "2027-03-01"],
      [2027, "2027-02-02", "2027-02-01"],
      [2026, "2027-01-12", "2027-01-12"],
    ]) {
      expect(
        parseCalendarRows([[...CALENDAR_HEADERS], [year, "Holiday", "holiday", start, end]]).errors,
      ).toHaveLength(1);
    }
  });
  it("rejects duplicate event names/types and unknown types", () => {
    expect(
      parseCalendarRows(calendarRows([event, { ...event, name: " mapinduzi   day " }])).errors,
    ).toHaveLength(1);
    expect(
      parseCalendarRows(calendarRows([{ ...event, period_type: "party" }])).errors,
    ).toHaveLength(1);
  });
  it("updates matching saved events and assigns new IDs only for new events", () => {
    const existing = [{ ...event, id: "saved" }];
    const revised = { ...event, end_date: "2027-01-13" };
    expect(
      mergeCalendarEvents([revised, { ...event, name: "New holiday" }], existing, () => "new"),
    ).toEqual([
      { ...revised, id: "saved" },
      { ...event, name: "New holiday", id: "new" },
    ]);
    expect(existing).toEqual([{ ...event, id: "saved" }]);
  });
});
