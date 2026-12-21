import type { Json } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { DocOptions } from "@/components/docs/DocumentView";
import { readItems, type readOrder } from "./orders.server";
import { yearLabel, yearRange } from "./academic-year";
import { orderedActivities } from "./activity-order";
import { canDownload } from "./document-access";

export async function loadDocument(order: NonNullable<Awaited<ReturnType<typeof readOrder>>>) {
  const [category, grade, subject, period, raw] = await Promise.all([
    supabaseAdmin.from("document_categories").select("layout").eq("id", order.category_id).single(),
    supabaseAdmin.from("classes").select("name,level").eq("id", order.class_id).single(),
    supabaseAdmin.from("subjects").select("name").eq("id", order.subject_id).single(),
    supabaseAdmin
      .from("period_configs")
      .select("periods_per_week,period_minutes")
      .eq("class_id", order.class_id)
      .eq("subject_id", order.subject_id)
      .maybeSingle(),
    readItems(order.subject_id, order.class_id),
  ]);
  if (!category.data || !grade.data || !subject.data || !raw.length || period.error)
    throw new Error("This document's teaching content is unavailable.");
  const range = yearRange(order.year, grade.data.level);
  const calendar = await supabaseAdmin
    .from("calendar_terms")
    .select("*")
    .gte("end_date", range.from)
    .lte("start_date", range.to)
    .order("start_date");
  if (!calendar.data?.length) throw new Error("Calendar unavailable.");
  const remaining = new Map(raw.map((row) => [row.id, row]));
  const items = order.arrangement.flatMap((id) => {
    const row = remaining.get(id);
    remaining.delete(id);
    return row ? [row] : [];
  });
  items.push(...remaining.values());
  const selected = (order.options as { activity_order?: string[] } | null)?.activity_order;
  const props = {
    layout: category.data.layout,
    header: {
      teacher: order.teacher_name,
      school: order.school_name,
      subject: subject.data.name,
      klass: grade.data.name,
      year: yearLabel(order.year, grade.data.level),
    },
    items: selected?.length
      ? orderedActivities(raw, selected).map((row) => ({
          ...row,
          document_data: row.document_data as Json,
        }))
      : items,
    terms: calendar.data,
    periodsPerWeek: period.data?.periods_per_week ?? 4,
    periodMinutes: period.data?.period_minutes ?? 40,
    options: order.options as DocOptions,
  };
  if (canDownload(order)) return { kind: "full" as const, props };
  const { previewInput } = await import("./preview.server");
  return { kind: "preview" as const, input: previewInput(props) };
}
