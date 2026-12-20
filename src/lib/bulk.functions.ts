import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { bulkQuote } from "./bulk";

const id = z.string().uuid();
const schema = z.object({
  level: z.enum(["Primary", "O-Level", "A-Level"]),
  allow_blank_names: z.boolean().default(false),
  mode: z.enum(["teacher", "school"]),
  school_name: z.string().trim().min(2).max(160),
  phone_number: z.string().regex(/^(\+?255|0)[67]\d{8}$/),
  year: z.number().int().min(2020).max(2100),
  network: z.enum(["mpesa", "airtel", "mixx", "halopesa"]),
  categories: z.array(id).min(1).max(30),
  assignments: z
    .array(z.object({ class_id: id, subject_id: id, teacher_name: z.string().trim().max(120) }))
    .min(1)
    .max(500),
  expected: z.number().int().positive(),
});
export const createBulk = createServerFn({ method: "POST" })
  .validator((d) => schema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { newReference, randomToken, userIdFromBearer, readItems } =
      await import("./orders.server");
    const { estimateProgramme, programmeItems } = await import("./programme");
    const { yearRange } = await import("./academic-year");
    const [settings, categories, classes, subjects, configs, terms, user_id] = await Promise.all([
      db.from("app_settings").select("bulk_discount,bulk_minimum").single(),
      db
        .from("document_categories")
        .select("id,base_price_tzs")
        .in("id", data.categories)
        .eq("is_active", true),
      db.from("classes").select("id,name,level"),
      db.from("subjects").select("id,name,registered_class_ids"),
      db.from("period_configs").select("*"),
      db
        .from("calendar_terms")
        .select("*")
        .gte("end_date", data.year + "-01-01")
        .lte("start_date", data.year + 1 + "-06-30")
        .order("start_date"),
      userIdFromBearer(getRequestHeader("authorization")),
    ]);
    if (
      !settings.data ||
      categories.data?.length !== data.categories.length ||
      !classes.data ||
      !subjects.data ||
      !terms.data ||
      !configs.data
    )
      throw new Error("Refresh to check the available documents and prices.");
    const { bulk_discount, bulk_minimum } = settings.data;
    const quote = bulkQuote(data.assignments, categories.data, bulk_discount, bulk_minimum);
    const discount = quote.count >= bulk_minimum ? bulk_discount : 0;
    if (
      quote.duplicate ||
      quote.count < 2 ||
      quote.total !== data.expected ||
      quote.total > 2147483647
    )
      throw new Error("Check for duplicate assignments or changed prices. Refresh and try again.");
    if (
      data.assignments.some(
        (r) => r.teacher_name.length < 2 && (r.teacher_name !== "" || !data.allow_blank_names),
      )
    )
      throw new Error("Confirm blank teacher names before continuing.");
    const checked = new Set<string>();
    for (const [i, row] of data.assignments.entries()) {
      if (data.mode === "teacher" && row.teacher_name !== data.assignments[0]!.teacher_name)
        throw new Error("Choose whole school for multiple teachers.");
      const key = row.class_id + row.subject_id;
      if (checked.has(key)) continue;
      const cl = classes.data.find((c) => c.id === row.class_id),
        sub = subjects.data.find((s) => s.id === row.subject_id);
      if (!cl || cl.level !== data.level || !sub?.registered_class_ids.includes(cl.id))
        throw new Error("Check assignment " + (i + 1));
      const cfg = configs.data.find((c) => c.class_id === cl.id && c.subject_id === sub.id);
      const items = await readItems(sub.id, cl.id);
      const range = yearRange(data.year, cl.level);
      const calendar = terms.data.filter(
        (t) => t.start_date <= range.to && t.end_date >= range.from,
      );
      const plan = estimateProgramme({
        loads: programmeItems(items).map((r) => r.periods),
        terms: calendar,
        klass: cl.name,
        subject: sub.name,
        year: data.year,
        advanced: cl.level === "A-Level",
        periodsPerWeek: cfg?.periods_per_week ?? 4,
        minutes: cfg?.period_minutes ?? 40,
      });
      if (!items.length || !plan.finish || plan.shortage)
        throw new Error(
          "No complete teaching plan for " +
            sub.name +
            " · " +
            cl.name +
            " in " +
            data.year +
            ". Change the year or remove this assignment.",
        );
      checked.add(key);
    }
    const items = data.assignments.flatMap((a) =>
      data.categories.map((category_id) => ({ ...a, category_id })),
    );
    const reference = newReference(),
      token = randomToken();
    const { error } = await db.from("document_orders").insert({
      ...items[0]!,
      teacher_name: items.find((r) => r.teacher_name)?.teacher_name || data.school_name,
      reference,
      recovery_token: token,
      user_id,
      year: data.year,
      school_name: data.school_name,
      phone_number: data.phone_number,
      arrangement: [],
      options: {
        bulk: { mode: data.mode, items, discount, subtotal: quote.subtotal },
        payment_provider: data.network,
      },
      provider: data.network,
      amount_tzs: quote.total,
      status: "pending",
    });
    if (error) throw new Error("Unable to save the bulk order.");
    return { reference, token };
  });
