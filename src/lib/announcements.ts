import type { Announcement } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";

export type Post = Omit<Announcement, "created_at" | "updated_at" | "id">;

export const destinations = {
  "": ["No link", "Bila kiungo"],
  tools: ["Choose a document", "Chagua nyaraka"],
  pricing: ["See prices", "Angalia bei"],
  "scheme-of-work": ["Create a scheme of work", "Tengeneza azimio la kazi"],
  "lesson-plan": ["Create a lesson plan", "Tengeneza andalio la somo"],
  logbook: ["Create a logbook", "Tengeneza daftarisi"],
  recover: ["Recover a purchase", "Rejesha ununuzi"],
  contact: ["Contact us", "Wasiliana nasi"],
} satisfies Record<Post["destination"], [string, string]>;

export function tanzaniaToday(now = new Date()) {
  // Tanzania uses UTC+03 year round.
  return new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function postStatus(
  post: Pick<Post, "is_published" | "starts_on" | "ends_on">,
  today = tanzaniaToday(),
) {
  if (!post.is_published) return "Draft";
  if (post.starts_on && post.starts_on > today) return "Scheduled";
  if (post.ends_on && post.ends_on < today) return "Expired";
  return "Live";
}

export function postText(post: Post, sw: boolean) {
  return {
    kind: post.kind === "news" ? (sw ? "Habari" : "News") : sw ? "Ofa" : "Promo",
    title: (sw && post.title_sw) || post.title_en,
    body: (sw && post.body_sw) || post.body_en,
    action: destinations[post.destination][sw ? 1 : 0],
  };
}

export async function getLivePosts(signal: AbortSignal) {
  const { data, error } = await supabase
    .from("announcements")
    .select("*")
    .eq("is_published", true)
    .order("updated_at", { ascending: false })
    .abortSignal(signal);
  if (error) throw error;
  // Administrators can see scheduled posts under RLS. Keep the public view consistent for them.
  return data.filter((post) => postStatus(post) === "Live");
}
