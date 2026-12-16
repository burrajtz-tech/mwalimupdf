import { normalizeMethods } from "./payment-methods";
import { planningTopics, availableSubjects } from "./planning.functions";
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { yearRange } from "@/lib/academic-year";
import { getPublicSettings } from "@/lib/settings.functions";

export async function getDocumentCategories(signal: AbortSignal) {
  const { data, error } = await supabase
    .from("document_categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order")
    .abortSignal(signal);
  if (error) throw error;
  return data;
}

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: ({ signal }) => getDocumentCategories(signal),
});
export const catalogQuery = queryOptions({
  queryKey: ["catalog"],
  queryFn: async () => {
    const [s, c] = await Promise.all([
      supabase.from("subjects").select("*").order("name"),
      supabase.from("classes").select("*").order("rank"),
    ]);
    if (s.error) throw s.error;
    if (c.error) throw c.error;
    return { subjects: s.data, classes: c.data };
  },
});
export const contentQuery = (subjectId: string, classId: string) =>
  queryOptions({
    queryKey: ["content", subjectId, classId],
    enabled: !!subjectId && !!classId,
    queryFn: () => planningTopics({ data: { subject: subjectId, grade: classId } }),
  });
export const calendarQuery = (year: number, level?: string | null) =>
  queryOptions({
    queryKey: level === "A-Level" ? ["calendar", year, "A-Level"] : ["calendar", year],
    queryFn: async () => {
      const r = yearRange(year, level);
      const q = supabase.from("calendar_terms").select("*");
      const { data, error } = await q
        .gte("end_date", r.from)
        .lte("start_date", r.to)
        .order("start_date");
      if (error) throw error;
      return data;
    },
  });
export const periodConfigQuery = (subjectId: string, classId: string) =>
  queryOptions({
    queryKey: ["period", subjectId, classId],
    enabled: !!subjectId && !!classId,
    queryFn: async () => {
      const { data } = await supabase
        .from("period_configs")
        .select("*")
        .eq("subject_id", subjectId)
        .eq("class_id", classId)
        .maybeSingle();
      return data ?? { periods_per_week: 4, period_minutes: 40 };
    },
  });
export const formatTZS = (n: number) => "TZS " + n.toLocaleString("en-US");
export const settingsQuery = queryOptions({
  queryKey: ["app-settings"],
  queryFn: () => getPublicSettings(),
});

// Load only IDs when showing teachers which registrations have published material.
export const publishedSubjectsQuery = (classId: string) =>
  queryOptions({
    queryKey: ["content", "published-subjects", classId],
    enabled: !!classId,
    queryFn: () => availableSubjects({ data: classId }),
  });

// Only authenticated administrators can read SMS templates through the RLS policy.
export const adminSettingsQuery = queryOptions({
  queryKey: ["app-settings", "admin"],
  queryFn: async () => {
    const { data, error } = await supabase.from("app_settings").select("*").single();
    if (error) throw error;
    return { ...data, payment_methods: normalizeMethods(data.payment_methods) };
  },
});
