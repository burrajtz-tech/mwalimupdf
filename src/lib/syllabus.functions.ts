import { localPreview } from "@/lib/environment";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const generateSyllabus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({ subject_id: z.string().uuid(), class_id: z.string().uuid(), replace: z.boolean() })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    if (localPreview) throw new Error("Automatic drafting is off in this preview.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: isAdmin } = await supabaseAdmin.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Only administrators can generate content.");
    if (!process.env["LOVABLE_API_KEY"])
      throw new Error("Automatic drafting is not configured. Upload a workbook in Content.");
    const { fillSyllabus } = await import("./syllabus-fill.server");
    return fillSyllabus(
      supabaseAdmin,
      data.subject_id,
      data.class_id,
      data.replace,
      context.userId,
    );
  });
