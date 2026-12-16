import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const availableSubjects = createServerFn({ method: "GET" })
  .validator((d) => z.string().uuid().parse(d))
  .handler(async ({ data: classId }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ids = new Set<string>();
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await supabaseAdmin
        .from("content_items")
        .select("subject_id")
        .eq("class_id", classId)
        .eq("is_published", true)
        .order("subject_id")
        .order("id")
        .range(offset, offset + 499);
      if (error) throw new Error("Could not read subject availability.");
      data.forEach((row) => ids.add(row.subject_id));
      if (data.length < 500) return [...ids];
    }
  });

export const planningTopics = createServerFn({ method: "GET" })
  .validator((d) => z.object({ subject: z.string().uuid(), grade: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { readItems } = await import("./orders.server");
    const { programmeItems } = await import("./programme");
    const items = await readItems(data.subject, data.grade);
    // Show only what the ordering and capacity steps need. The detailed lesson
    // content, teaching activities and assessments stay on the server.
    return {
      topics: items.map(({ id, main_activity, specific_competence, periods }) => ({
        id,
        main_activity,
        specific_competence,
        periods,
      })),
      loads: programmeItems(items).map((i) => i.periods),
    };
  });
