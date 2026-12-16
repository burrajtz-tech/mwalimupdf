import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

// The application's recovery flow never sends links for administrator accounts.
// Auth-provider recovery remains independently managed by Cloud Auth.
export const requestTeacherPasswordReset = createServerFn({ method: "POST" })
  .validator((input) => z.object({ email: z.string().trim().email().max(200) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roles, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin");
    if (roleError) throw new Error("Password recovery is temporarily unavailable.");
    for (const role of roles) {
      const { data: admin, error } = await supabaseAdmin.auth.admin.getUserById(role.user_id);
      if (error) throw new Error("Password recovery is temporarily unavailable.");
      if (admin.user?.email?.toLowerCase() === data.email.toLowerCase()) return { accepted: true };
    }
    const origin = new URL(getRequest().url).origin;
    const { error } = await supabaseAdmin.auth.resetPasswordForEmail(data.email, {
      redirectTo: `${origin}/reset-password`,
    });
    if (error) throw new Error("Could not request recovery. Please try again later.");
    return { accepted: true };
  });
