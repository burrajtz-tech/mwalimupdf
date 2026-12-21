import { batchOf } from "./bulk";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { canDownload, displayStatus, receiptPattern } from "./document-access";
import { lipaInstructions } from "./payment-methods";
import { validOrientation } from "./programme-rules";
import { validateTimetable } from "./schedule";

const createSchema = z.object({
  category_id: z.string().uuid(),
  subject_id: z.string().uuid(),
  class_id: z.string().uuid(),
  year: z.number().int().min(2020).max(2100),
  teacher_name: z.string().trim().min(2).max(120),
  school_name: z.string().trim().min(2).max(160),
  phone_number: z
    .string()
    .trim()
    .regex(/^(\+?255|0)[67]\d{8}$/, "Use a Tanzanian mobile number"),
  email: z.string().trim().email().max(200).optional(),
  arrangement: z.array(z.string().uuid()).max(500),
  options: z
    .object({
      activity_order: z
        .array(z.string().regex(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}(?::\d{1,4})?$/i))
        .max(2000)
        .optional(),
      textbook_references: z.array(z.string().trim().min(1).max(250)).optional(),
      textbook_reference: z.string().trim().max(250).optional(),
      orientation_weeks: z.number().int().min(0).max(8).optional(),
      teaching_slots: z
        .array(
          z.object({
            day: z.number().int().min(1).max(6),
            start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
            periods: z.number().int().min(1).max(2),
          }),
        )
        .max(40)
        .optional(),
      teaching_days: z.array(z.number().int().min(1).max(5)).max(5).optional(),
      start_time: z
        .string()
        .regex(/^\d{2}:\d{2}$/)
        .optional(),
      end_time: z
        .string()
        .regex(/^\d{2}:\d{2}$/)
        .optional(),
      registered_girls: z.number().int().min(0).max(500).optional(),
      registered_boys: z.number().int().min(0).max(500).optional(),
      logbook_dates: z.enum(["auto", "blank"]).optional(),
      payment_provider: z.enum(["mpesa", "airtel", "mixx", "halopesa"]).optional(),
    })
    .default({}),
});

export const createOrder = createServerFn({ method: "POST" })
  .validator((d) => createSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { newReference, randomToken, userIdFromBearer } = await import("./orders.server");
    const { data: cat, error: catErr } = await supabaseAdmin
      .from("document_categories")
      .select("base_price_tzs, is_active, layout")
      .eq("id", data.category_id)
      .single();
    if (catErr || !cat?.is_active) throw new Error("This document type is not available.");
    const { data: subject } = await supabaseAdmin
      .from("subjects")
      .select("registered_class_ids")
      .eq("id", data.subject_id)
      .single();
    if (!subject?.registered_class_ids.includes(data.class_id))
      throw new Error("Choose a registered class for this subject.");
    if (data.options.activity_order?.length) {
      const { readItems } = await import("./orders.server");
      const { activityGroups } = await import("./activity-order");
      const available = new Set(
        activityGroups(await readItems(data.subject_id, data.class_id)).map((g) => g.id),
      );
      if (
        data.arrangement.length ||
        data.options.activity_order.some((id) => !available.delete(id))
      )
        throw new Error("The activity list changed. Please review your teaching order.");
    }
    if (data.options.orientation_weeks) {
      const { data: chosen } = await supabaseAdmin
        .from("classes")
        .select("name")
        .eq("id", data.class_id)
        .single();
      if (!chosen || !validOrientation(chosen.name, data.options.orientation_weeks)) {
        throw new Error("Orientation and baseline weeks are only available for Form One.");
      }
    }
    if (data.options.teaching_slots?.length) {
      const { data: config } = await supabaseAdmin
        .from("period_configs")
        .select("periods_per_week, period_minutes")
        .eq("subject_id", data.subject_id)
        .eq("class_id", data.class_id)
        .maybeSingle();
      const errors = validateTimetable(
        data.options.teaching_slots,
        config?.periods_per_week ?? 4,
        config?.period_minutes ?? 40,
      );
      if (errors.length) throw new Error(errors[0]);
    }
    const userId = await userIdFromBearer(getRequestHeader("authorization"));
    const reference = newReference();
    const recovery_token = randomToken();
    const { error } = await supabaseAdmin.from("document_orders").insert({
      ...data,
      email: data.email ?? null,
      reference,
      recovery_token,
      user_id: userId,
      amount_tzs: cat.base_price_tzs,
      provider: data.options.payment_provider ?? null,
      status: "pending",
    });
    if (error) {
      console.error("Could not insert order", error.code);
      throw new Error("Could not save your document.");
    }
    return { reference, token: recovery_token };
  });

const accessSchema = z.object({
  reference: z.string().min(4).max(40),
  token: z.string().min(10).max(100),
});

export const getOrder = createServerFn({ method: "POST" })
  .validator((d) => accessSchema.parse(d))
  .handler(async ({ data }) => {
    const { readOrder } = await import("./orders.server");
    const order = await readOrder(data);
    if (!order) return null;
    const { arrangement: _arrangement, ...details } = order;
    return { ...details, status: displayStatus(order) };
  });

export const getDocument = createServerFn({ method: "POST" })
  .validator((d) =>
    accessSchema.extend({ index: z.number().int().nonnegative().default(0) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { readOrder } = await import("./orders.server");
    const order = await readOrder(data);
    if (!order) throw new Error("Document not found.");
    const { loadDocument } = await import("./document.server");
    const batch = batchOf(order.options);
    const entry = batch?.items[data.index];
    if (!entry && data.index !== 0) throw new Error("Invalid document selection.");
    return loadDocument(entry ? { ...order, ...entry, options: {} } : order);
  });

// The customer can report activity and a transaction ID but cannot set a price,
// confirm receipt of funds, or change the order's access level.
export const recordActivity = createServerFn({ method: "POST" })
  .validator((d) =>
    accessSchema
      .extend({
        stage: z.enum(["preview", "checkout"]),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const at = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("document_orders")
      .update(data.stage === "checkout" ? { checkout_at: at } : { previewed_at: at })
      .eq("reference", data.reference)
      .eq("recovery_token", data.token)
      .in("status", ["pending", "exempt"]);
    if (error) throw new Error("Could not record activity.");
  });

export const reportPayment = createServerFn({ method: "POST" })
  .validator((d) =>
    accessSchema
      .extend({
        receipt: z.string().trim().toUpperCase().regex(receiptPattern),
        network: z.string().min(1).max(80),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { readOrder } = await import("./orders.server");
    const order = await readOrder(data);
    if (!order || canDownload(order)) throw new Error("Payment is not pending.");
    const { data: settings } = await supabaseAdmin
      .from("app_settings")
      .select("lipa_namba, payment_methods")
      .maybeSingle();
    if (
      !settings ||
      !/^\d+$/.test(settings.lipa_namba.trim()) ||
      !lipaInstructions(settings.payment_methods).some((method) => method.name === data.network)
    )
      throw new Error("Payment instructions are unavailable.");
    const at = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("document_orders")
      .update({
        checkout_at: at,
        payment_submitted_at: at,
        payment_reference: data.receipt,
        provider: data.network,
      })
      .eq("id", order.id)
      .in("status", ["pending", "exempt"])
      .select("id")
      .single();
    if (error) throw new Error("Could not submit the payment reference.");
    return { submitted: true };
  });

export const recoverOrders = createServerFn({ method: "POST" })
  .validator((d) =>
    z
      .object({
        phone_number: z
          .string()
          .trim()
          .regex(/^(\+?255|0)?[67]\d{8}$/, "Use a Tanzanian mobile number"),
        school_name: z.string().trim().min(2).max(200),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { schoolMatches } = await import("./recovery");
    const last9 = data.phone_number.replace(/\D/g, "").slice(-9);
    const { data: orders } = await supabaseAdmin
      .from("document_orders")
      .select(
        "reference, options, recovery_token, status, provider, paid_at, year, created_at, phone_number, teacher_name, school_name, document_categories(name_en), subjects(name), classes(name)",
      )
      .like("phone_number", `%${last9}`)
      .order("created_at", { ascending: false })
      .limit(100);
    return (orders ?? [])
      .filter(
        (o) =>
          o.phone_number.replace(/\D/g, "").endsWith(last9) &&
          schoolMatches(data.school_name, o.school_name),
      )
      .map((o) => ({
        reference: o.reference,
        token: o.recovery_token,
        status: displayStatus(o),
        year: o.year,
        created_at: o.created_at,
        teacher_name: o.teacher_name,
        school_name: o.school_name,
        category: batchOf(o.options)
          ? "Bulk · " + batchOf(o.options)?.items.length + " documents"
          : (o.document_categories?.name_en ?? ""),
        subject: o.subjects?.name ?? "",
        klass: o.classes?.name ?? "",
      }));
  });
