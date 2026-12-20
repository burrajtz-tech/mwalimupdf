// A disposable, loopback-only copy. Never use a hosted or existing data directory.
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseWeeklyWorkbook } from "../src/lib/weekly-workbook.ts";

async function loadReview(db, records) {
  const { rows: classes } = await db.query("select id,name from public.classes");
  const { rows: subjects } = await db.query(
    "select id,name,registered_class_ids from public.subjects",
  );
  let total = 0;
  for (const { subject, sheets } of records) {
    const s = subjects.find((x) => x.name === subject);
    if (!s) throw new Error("Missing subject " + subject);
    const result = parseWeeklyWorkbook(
      sheets,
      subject,
      classes.filter((c) => s.registered_class_ids.includes(c.id)),
    );
    if (result.errors.length) throw new Error(result.errors[0]);
    for (const c of result.classes) {
      // The review DB starts with example records. Replace these only in this disposable copy.
      await db.query("delete from public.content_items where subject_id=$1 and class_id=$2", [
        s.id,
        c.class_id,
      ]);
      await db.query(
        `insert into public.content_items(subject_id,class_id,sequence_order,main_competence,specific_competence,main_activity,specific_activities,periods,reference,methods,resources,assessment,document_data,language)
           select $1,$2,r.sequence_order,r.main_competence,r.specific_competence,r.main_activity,r.specific_activities,r.periods,r.reference,r.methods,r.resources,r.assessment,r.document_data,$3
           from jsonb_populate_recordset(null::public.content_items, $4::jsonb) r`,
        [s.id, c.class_id, c.language, JSON.stringify(c.rows)],
      );
      total++;
    }
  }
  return total;
}
export async function startReview() {
  const { rows, calendar } = JSON.parse(await readFile("local/curriculum-review.local", "utf8"));
  const dir = await mkdtemp(join(tmpdir(), "mwalimu-review-"));
  process.env.PREVIEW_DATA_DIR = dir;
  process.env.HOST = "127.0.0.1";
  process.env.PORT = "3199";
  process.env.VITE_BACKEND = "local";
  const { startPreview } = await import("./preview.mjs");
  const backend = await startPreview(3199, "127.0.0.1", async (db) => {
    // This database lives only in the new temporary directory created above.
    await db.query("delete from public.calendar_terms");
    await db.query(
      "insert into public.calendar_terms select * from jsonb_populate_recordset(null::public.calendar_terms,$1::jsonb)",
      [JSON.stringify(calendar)],
    );
    const n = await loadReview(db, rows);
    console.log(n + " syllabus sheets loaded into an isolated review database.");
  });
  await backend.close();
  await import("../server.mjs");
}
await startReview();
