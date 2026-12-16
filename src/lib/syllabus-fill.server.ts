import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { draftSyllabus } from "./syllabus.server";

/** Generate and publish content for one subject + class. Skips when content exists unless replace is set. */
export async function fillSyllabus(
  db: SupabaseClient<Database>,
  subjectId: string,
  classId: string,
  replace: boolean,
  actorId: string | null,
) {
  const [{ data: subject }, { data: klass }, { data: pc }, { count }] = await Promise.all([
    db.from("subjects").select("name").eq("id", subjectId).single(),
    db.from("classes").select("name, level").eq("id", classId).single(),
    db
      .from("period_configs")
      .select("periods_per_week")
      .eq("subject_id", subjectId)
      .eq("class_id", classId)
      .maybeSingle(),
    db
      .from("content_items")
      .select("id", { count: "exact", head: true })
      .eq("subject_id", subjectId)
      .eq("class_id", classId),
  ]);
  if (!subject || !klass) throw new Error("Subject or class not found.");
  if ((count ?? 0) > 0 && !replace) return { status: "exists" as const, rows: count ?? 0 };
  const rows = await draftSyllabus(
    subject.name,
    klass.name,
    klass.level,
    pc?.periods_per_week ?? 4,
  );
  if (!rows.length) throw new Error("No content was produced. Try again.");
  const del = await db
    .from("content_items")
    .delete()
    .eq("subject_id", subjectId)
    .eq("class_id", classId);
  if (del.error) throw del.error;
  const ins = await db
    .from("content_items")
    .insert(rows.map((r) => ({ ...r, subject_id: subjectId, class_id: classId })));
  if (ins.error) throw ins.error;
  await db.from("audit_logs").insert({
    actor_id: actorId,
    action: "content.generate",
    entity: "content_items",
    details: { subject: subject.name, class: klass.name, rows: rows.length },
  });
  return { status: "generated" as const, rows: rows.length };
}
