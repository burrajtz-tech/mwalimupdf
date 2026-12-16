import { ClassFilter } from "@/components/ClassFilter";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { calendarQuery, catalogQuery } from "@/lib/queries";
import { isTeachingDate, teachingWeeks } from "@/lib/schedule";
import { logAudit } from "@/lib/audit";
import {
  calendarRows,
  mergeCalendarEvents,
  parseCalendarRows,
  type CalendarEvent,
} from "@/lib/calendar-workbook";

export const Route = createFileRoute("/_authenticated/admin/calendar")({
  head: () => ({
    meta: [
      { title: "Academic calendar — MwalimuPDF" },
      { name: "description", content: "Manage teaching weeks and subject lesson timing." },
      { property: "og:title", content: "Academic calendar — MwalimuPDF" },
      { property: "og:description", content: "Manage teaching weeks and subject lesson timing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CalendarAdmin,
});

function eventLabel(type: string) {
  if (type === "holiday") return "Public holiday";
  if (type === "break") return "Break / long vacation";
  return type;
}

function CalendarAdmin() {
  const qc = useQueryClient();
  const [grade, setGrade] = useState("");
  const [year, setYear] = useState(2027);
  const { data: terms } = useQuery(calendarQuery(year));
  const weeks = teachingWeeks(terms ?? []);
  const days = weeks.reduce((count, week) => {
    for (let i = 0; i < 5; i++) {
      const day = new Date(week.start.getTime() + i * 86400000);
      if (day.getUTCFullYear() === year && isTeachingDate(day, terms ?? [])) count++;
    }
    return count;
  }, 0);
  const templateCalendar = useQuery(calendarQuery(2027));
  const [review, setReview] = useState<{ events: CalendarEvent[]; errors: string[] } | null>(null);
  const [fileBusy, setFileBusy] = useState(false);
  const { data: catalog } = useQuery(catalogQuery);
  const { data: configs } = useQuery({
    queryKey: ["period-configs"],
    queryFn: async () => (await supabase.from("period_configs").select("*")).data ?? [],
  });
  const [n, setN] = useState({ name: "", period_type: "teaching", start_date: "", end_date: "" });
  const downloadCalendar = async (template: boolean) => {
    setFileBusy(true);
    try {
      const XLSX = await import("xlsx");
      const events = template ? templateCalendar.data : terms;
      if (!events?.length) throw new Error("No calendar events available to download.");
      const workbook = XLSX.utils.book_new();
      const sheet = XLSX.utils.aoa_to_sheet(calendarRows(events));
      sheet["!cols"] = [{ wch: 8 }, { wch: 30 }, { wch: 18 }, { wch: 16 }, { wch: 16 }];
      XLSX.utils.book_append_sheet(workbook, sheet, "Events");
      XLSX.writeFile(workbook, `mwalimu-pdf-calendar-${template ? "2027-template" : year}.xlsx`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not download calendar.");
    } finally {
      setFileBusy(false);
    }
  };
  const uploadCalendar = async (file: File) => {
    setFileBusy(true);
    try {
      const XLSX = await import("xlsx");
      const workbook = XLSX.read(await file.arrayBuffer(), { cellDates: false });
      const sheet = workbook.Sheets["Events"];
      setReview(
        sheet
          ? parseCalendarRows(
              XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "", raw: true }),
              !!workbook.Workbook?.WBProps?.date1904,
            )
          : { events: [], errors: ["The workbook needs an Events worksheet."] },
      );
    } catch {
      toast.error("Could not read this Excel calendar.");
    } finally {
      setFileBusy(false);
    }
  };
  const importEvents = useMutation({
    mutationFn: async () => {
      if (!review?.events.length || review.errors.length)
        throw new Error("Correct the calendar errors before saving.");
      const years = [...new Set(review.events.map((event) => event.year))];
      const { data: existing, error: readError } = await supabase
        .from("calendar_terms")
        .select("*")
        .in("year", years);
      if (readError) throw readError;
      const rows = mergeCalendarEvents(review.events, existing ?? [], () => crypto.randomUUID());
      const { error } = await supabase.from("calendar_terms").upsert(rows, { onConflict: "id" });
      if (error) throw error;
      await logAudit("calendar.import", "calendar_terms", { years, events: rows.length });
      return years[0];
    },
    onSuccess: (firstYear) => {
      if (firstYear) setYear(firstYear);
      setReview(null);
      qc.invalidateQueries({ queryKey: ["calendar"] });
      toast.success("Calendar saved");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not save calendar."),
  });
  const addTerm = useMutation({
    mutationFn: async () => {
      const parsed = parseCalendarRows([
        ["Year", "Event", "Type", "Start Date", "End Date"],
        [year, n.name, n.period_type, n.start_date, n.end_date],
      ]);
      if (parsed.errors.length) throw new Error(parsed.errors[0]);
      const { error } = await supabase.from("calendar_terms").insert({ ...n, year });
      if (error) throw error;
      await logAudit("calendar.add", "calendar_terms", { ...n, year });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["calendar"] });
      setN({ name: "", period_type: "teaching", start_date: "", end_date: "" });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not add"),
  });
  const delTerm = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("calendar_terms").delete().eq("id", id);
      if (error) throw error;
      await logAudit("calendar.delete", "calendar_terms", { id });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["calendar"] }),
    onError: () => toast.error("Could not remove event."),
  });
  const setPpw = useMutation({
    mutationFn: async (v: { subject_id: string; class_id: string; periods_per_week: number }) => {
      const { error } = await supabase
        .from("period_configs")
        .upsert(v, { onConflict: "subject_id,class_id" });
      if (error) throw error;
      await logAudit("periods.update", "period_configs", v);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["period-configs"] });
      qc.invalidateQueries({ queryKey: ["period"] });
      toast.success("Saved");
    },
  });
  return (
    <div className="space-y-8">
      <h1 className="page-title">Calendar &amp; periods</h1>
      <section>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-xl font-bold">Academic calendar</h2>
          <Input
            type="number"
            className="w-24"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            aria-label="Year"
          />
          <span className="text-sm text-muted-foreground">
            {weeks.length} teaching weeks · {days} teaching days
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={fileBusy || !templateCalendar.data?.length}
            onClick={() => void downloadCalendar(true)}
          >
            <Download className="size-4" />
            2027 template
          </Button>
          <Button
            variant="outline"
            disabled={fileBusy || !terms?.length}
            onClick={() => void downloadCalendar(false)}
          >
            <Download className="size-4" />
            Download {year}
          </Button>
          <Button
            variant="outline"
            disabled={fileBusy || importEvents.isPending}
            onClick={() => document.getElementById("calendar-upload")?.click()}
          >
            <Upload className="size-4" />
            Upload calendar
          </Button>
          <input
            id="calendar-upload"
            aria-label="Calendar Excel file"
            className="hidden"
            type="file"
            accept=".xlsx,.xls"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadCalendar(file);
              event.target.value = "";
            }}
          />
        </div>
        {review && (
          <section className="mt-4 space-y-3 border-y py-4" aria-label="Calendar upload review">
            <h3 className="font-semibold">Calendar upload · {review.events.length} events</h3>
            {!!review.errors.length && (
              <ul role="alert" className="space-y-1 text-sm text-destructive">
                {review.errors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            )}
            {!!review.events.length && (
              <div className="max-h-72 overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted">
                    <tr>
                      {["Year", "Event", "Type", "Start", "End"].map((title) => (
                        <th key={title} className="p-2">
                          {title}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {review.events.map((event, i) => (
                      <tr key={i} className="border-b">
                        <td className="p-2">{event.year}</td>
                        <td className="p-2">{event.name}</td>
                        <td className="p-2">{eventLabel(event.period_type)}</td>
                        <td className="whitespace-nowrap p-2">{event.start_date}</td>
                        <td className="whitespace-nowrap p-2">{event.end_date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              Matching names and event types update the saved dates. Other saved events are kept.
            </p>
            <div className="flex gap-2">
              <Button
                disabled={!!review.errors.length || !review.events.length || importEvents.isPending}
                onClick={() => importEvents.mutate()}
              >
                {importEvents.isPending ? "Saving…" : "Save calendar"}
              </Button>
              <Button
                variant="ghost"
                disabled={importEvents.isPending}
                onClick={() => setReview(null)}
              >
                Cancel
              </Button>
            </div>
          </section>
        )}
        <ul className="mt-3 divide-y rounded-xl border bg-card">
          {terms?.map((t) => (
            <li
              key={t.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-3 text-sm"
            >
              <span className="min-w-0">
                <b>{t.name}</b> ·{" "}
                <span className="text-muted-foreground">
                  {t.period_type} · {t.start_date} → {t.end_date}
                </span>
              </span>
              <Button size="sm" variant="ghost" onClick={() => delTerm.mutate(t.id)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 grid gap-2 sm:grid-cols-5"
          onSubmit={(e) => {
            e.preventDefault();
            addTerm.mutate();
          }}
        >
          <Input
            aria-label="Event name"
            placeholder="Event name"
            value={n.name}
            onChange={(e) => setN({ ...n, name: e.target.value })}
            required
          />
          <select
            aria-label="Type"
            className="rounded-md border bg-background px-3 text-sm"
            value={n.period_type}
            onChange={(e) => setN({ ...n, period_type: e.target.value })}
          >
            {["teaching", "break", "holiday", "examination"].map((x) => (
              <option key={x} value={x}>
                {eventLabel(x)}
              </option>
            ))}
          </select>
          <Input
            type="date"
            aria-label="Start"
            value={n.start_date}
            onChange={(e) => setN({ ...n, start_date: e.target.value })}
            required
          />
          <Input
            type="date"
            aria-label="End"
            value={n.end_date}
            onChange={(e) => setN({ ...n, end_date: e.target.value })}
            required
          />
          <Button type="submit">Add period</Button>
        </form>
      </section>
      <section>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-xl font-bold">Periods per week</h2>
          <ClassFilter classes={catalog?.classes} value={grade} onChange={setGrade} />
        </div>
        <div className="mt-3 overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="p-2 text-left">Subject</th>
                {catalog?.classes
                  .filter((c) => !grade || c.id === grade)
                  .map((c) => (
                    <th key={c.id} className="p-2">
                      {c.name}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody>
              {catalog?.subjects
                .filter((s) => !grade || s.registered_class_ids.includes(grade))
                .map((s) => (
                  <tr key={s.id} className="border-t">
                    <td className="p-2 font-semibold">{s.name}</td>
                    {catalog.classes
                      .filter((c) => !grade || c.id === grade)
                      .map((c) => {
                        if (!s.registered_class_ids.includes(c.id))
                          return (
                            <td key={c.id} className="p-1 text-center text-muted-foreground">
                              —
                            </td>
                          );
                        const cfg = configs?.find(
                          (x) => x.subject_id === s.id && x.class_id === c.id,
                        );
                        return (
                          <td key={c.id} className="p-1">
                            <Input
                              type="number"
                              min={1}
                              max={14}
                              className="mx-auto w-16 text-center"
                              defaultValue={cfg?.periods_per_week ?? 4}
                              aria-label={`${s.name} ${c.name}`}
                              onBlur={(e) => {
                                const v = Number(e.target.value);
                                if (v > 0 && v !== (cfg?.periods_per_week ?? 4))
                                  setPpw.mutate({
                                    subject_id: s.id,
                                    class_id: c.id,
                                    periods_per_week: v,
                                  });
                              }}
                            />
                          </td>
                        );
                      })}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
