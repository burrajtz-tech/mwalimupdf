// Cloudflare always uses hosted Supabase. Only the Node development server can start Tinbase.
export const localPreview =
  import.meta.env.MODE !== "cloudflare" && import.meta.env["VITE_BACKEND"] !== "supabase";
