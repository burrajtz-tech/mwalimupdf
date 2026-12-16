import { createServerFn } from "@tanstack/react-start";
import { normalizeMethods } from "@/lib/payment-methods";

/** Public payment details shown to teachers; only these fields leave the server. */
export const getPublicSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("app_settings")
    .select("lipa_namba, lipa_name, default_year, payment_methods, payment_note")
    .maybeSingle();
  return {
    lipa_namba: data?.lipa_namba ?? "",
    lipa_name: data?.lipa_name ?? "",
    default_year: data?.default_year ?? 2026,
    payment_methods: normalizeMethods(data?.payment_methods),
    payment_note: data?.payment_note ?? "",
  };
});
