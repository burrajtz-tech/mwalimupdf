import { createServerFn } from "@tanstack/react-start";
import { lipaInstructions } from "@/lib/payment-methods";

/** Public payment details shown to teachers; only these fields leave the server. */
export const getPublicSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("app_settings")
    .select(
      "lipa_namba, lipa_name, bulk_discount, bulk_minimum, default_year, payment_methods, payment_note",
    )
    .maybeSingle();
  return {
    bulk_minimum: data?.bulk_minimum ?? 5,
    bulk_discount: data?.bulk_discount ?? 0,
    lipa_namba: data?.lipa_namba ?? "",
    lipa_name: data?.lipa_name ?? "",
    default_year: data?.default_year ?? 2026,
    payment_methods: lipaInstructions(data?.payment_methods),
    payment_note: data?.payment_note ?? "",
  };
});
