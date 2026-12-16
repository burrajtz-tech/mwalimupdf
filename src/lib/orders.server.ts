import { supabaseAdmin } from "@/integrations/supabase/client.server";

export function randomToken(bytes = 24) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}
export function newReference() {
  return "MD-" + randomToken(4).toUpperCase();
}
export async function userIdFromBearer(auth: string | undefined): Promise<string | null> {
  if (!auth?.startsWith("Bearer ")) return null;
  const { data } = await supabaseAdmin.auth.getUser(auth.slice(7));
  return data.user?.id ?? null;
}
export const PUBLIC_ORDER_COLUMNS =
  "id, reference, category_id, subject_id, class_id, year, teacher_name, school_name, phone_number, arrangement, options, amount_tzs, provider, status, paid_at, created_at, payment_submitted_at";

export async function readItems(subject: string, grade: string) {
  const { data, error } = await supabaseAdmin
    .from("content_items")
    .select("*")
    .eq("subject_id", subject)
    .eq("class_id", grade)
    .eq("is_published", true)
    .order("sequence_order")
    .order("id");
  if (error) throw new Error("Could not read teaching content.");
  return data;
}

export async function readOrder({ reference, token }: { reference: string; token: string }) {
  const { data, error } = await supabaseAdmin
    .from("document_orders")
    .select(PUBLIC_ORDER_COLUMNS)
    .eq("reference", reference)
    .eq("recovery_token", token)
    .maybeSingle();
  if (error) throw new Error("Could not check document access.");
  return data;
}
