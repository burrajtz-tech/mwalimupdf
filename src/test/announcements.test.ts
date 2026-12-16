import { describe, expect, it, vi } from "vitest";
import { postStatus, postText, tanzaniaToday, type Post } from "@/lib/announcements";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

const post: Post = {
  kind: "news",
  title_en: "Term dates",
  title_sw: "Tarehe za muhula",
  body_en: "Select the year.",
  body_sw: "",
  starts_on: "2027-01-03",
  ends_on: "2027-01-08",
  destination: "tools",
  is_published: true,
};

describe("Homepage news and promotions", () => {
  it("follows midnight in Tanzania, independent of the visitor's timezone", () => {
    expect(tanzaniaToday(new Date("2026-12-31T20:59:59.999Z"))).toBe("2026-12-31");
    expect(tanzaniaToday(new Date("2026-12-31T21:00:00.000Z"))).toBe("2027-01-01");
  });

  it("includes the full first and last day", () => {
    expect(postStatus(post, "2027-01-02")).toBe("Scheduled");
    expect(postStatus(post, "2027-01-03")).toBe("Live");
    expect(postStatus(post, "2027-01-08")).toBe("Live");
    expect(postStatus(post, "2027-01-09")).toBe("Expired");
    expect(postStatus({ ...post, starts_on: post.ends_on }, "2027-01-08")).toBe("Live");
  });

  it("leaves dates optional and never publishes a draft", () => {
    expect(postStatus({ ...post, starts_on: null, ends_on: null }, "2028-03-04")).toBe("Live");
    expect(postStatus({ ...post, is_published: false }, "2027-01-04")).toBe("Draft");
  });

  it("localizes promotions and falls back to English field by field", () => {
    expect(postText({ ...post, kind: "promo" }, true)).toEqual({
      kind: "Ofa",
      title: post.title_sw,
      body: post.body_en,
      action: "Chagua nyaraka",
    });
    expect(postText(post, false).title).toBe(post.title_en);
  });
});
