import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { ArrowRight, Megaphone, Plus, Tag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogTitle, DialogContent, DialogDescription } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogTitle,
  AlertDialogDescription,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Announcement } from "@/integrations/supabase/types";
import { logAudit } from "@/lib/audit";
import { postStatus, postText, destinations, tanzaniaToday, type Post } from "@/lib/announcements";

export const Route = createFileRoute("/_authenticated/admin/news")({
  head: () => ({
    meta: [{ title: "News & Promos — MwalimuPDF" }, { name: "robots", content: "noindex" }],
  }),
  component: News,
});

const blank: Post = {
  title_en: "",
  body_en: "",
  title_sw: "",
  body_sw: "",
  kind: "news",
  starts_on: null,
  ends_on: null,
  destination: "",
  is_published: false,
};
type EditedPost = Post & { id?: string };
type Change =
  { action: "save"; post: EditedPost } | { action: "delete" | "unpublish"; post: Announcement };

function News() {
  const qc = useQueryClient();
  const { userId } = Route.useRouteContext();
  const [editor, setEditor] = useState<EditedPost | null>(null);
  const [removing, setRemoving] = useState<Announcement | null>(null);
  const posts = useQuery({
    queryKey: ["announcements", "admin", userId],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const change = useMutation({
    mutationFn: async (change: Change) => {
      const table = supabase.from("announcements");
      const { post, action } = change;
      const { id } = post;
      const query =
        action === "delete"
          ? table.delete().eq("id", change.post.id)
          : action === "unpublish"
            ? table.update({ is_published: false }).eq("id", change.post.id)
            : id
              ? table.update(post).eq("id", id)
              : table.insert(post);
      const { data, error } = await query.select("id").single();
      if (error) throw error;
      await logAudit("announcement." + action, "announcements", {
        id: data.id,
        kind: post.kind,
        title: post.title_en,
        status: action === "save" ? postStatus(post) : action,
      });
    },
    onSuccess: (_, { action, post }) => {
      void qc.invalidateQueries({ queryKey: ["announcements"] });
      void qc.invalidateQueries({ queryKey: ["audit"] });
      setEditor(null);
      setRemoving(null);
      toast.success(
        action === "delete"
          ? "Post deleted"
          : action === "unpublish" || !post.is_published
            ? "Saved as draft"
            : postStatus(post) === "Scheduled"
              ? "Post scheduled"
              : "Post published",
      );
    },
    onError: () => toast.error("Could not save the change. Check your connection and try again."),
  });
  const busy = change.isPending;
  return (
    <>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="page-title">News &amp; Promos</h1>
          <p className="mt-2 text-muted-foreground">
            Live posts appear at the top of the home page, most recently edited first.
          </p>
        </div>
        <Button
          onClick={() => {
            change.reset();
            setEditor(blank);
          }}
          disabled={busy}
        >
          <Plus />
          Add post
        </Button>
      </div>
      {posts.isLoading && <p role="status">Loading posts…</p>}
      {posts.isError && (
        <p role="alert">
          Could not load posts.{" "}
          <Button variant="link" onClick={() => void posts.refetch()}>
            Try again
          </Button>
        </p>
      )}
      {posts.data?.length === 0 && (
        <div className="bg-muted p-8 text-center">
          Add a news story or promotion to get started.
        </div>
      )}
      <ul className="divide-y border-y">
        {posts.data?.map((post) => {
          const status = postStatus(post);
          const Icon = post.kind === "news" ? Megaphone : Tag;
          return (
            <li key={post.id} className="flex flex-wrap items-center justify-between gap-4 py-6">
              <div className="min-w-0 flex-[1_1_24rem] [overflow-wrap:anywhere]">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Icon className="size-4" /> {postText(post, false).kind}
                  <span
                    className={
                      status === "Live"
                        ? "bg-primary px-2 py-0.5 text-white"
                        : "bg-muted px-2 py-0.5"
                    }
                  >
                    {status}
                  </span>
                </div>
                <h2 className="mt-2 text-xl font-medium">{post.title_en}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{post.body_en}</p>
                <p className="mt-3 text-sm">
                  {post.starts_on ? "From " + post.starts_on : "No start date"} ·{" "}
                  {post.ends_on ? "Through " + post.ends_on : "No end date"} · EAT
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    change.reset();
                    setEditor(post);
                  }}
                >
                  Edit
                </Button>
                {post.is_published && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => change.mutate({ action: "unpublish", post })}
                  >
                    Unpublish
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  disabled={busy}
                  onClick={() => setRemoving(post)}
                >
                  Delete
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Dialog
        open={!!editor}
        onOpenChange={(open) => {
          if (!open && !busy) setEditor(null);
        }}
      >
        {editor && (
          <Editor
            initial={editor}
            busy={busy}
            error={change.isError}
            onSave={(post) => change.mutate({ action: "save", post })}
          />
        )}
      </Dialog>
      <AlertDialog
        open={!!removing}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
      >
        <AlertDialogContent className="w-[92%]">
          <AlertDialogTitle>Delete this post?</AlertDialogTitle>
          <AlertDialogDescription className="[overflow-wrap:anywhere]">
            “{removing?.title_en}” will be permanently removed.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive"
              onClick={() => removing && change.mutate({ action: "delete", post: removing })}
            >
              Delete post
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Editor({
  initial,
  busy,
  error,
  onSave,
}: {
  initial: EditedPost;
  busy: boolean;
  error: boolean;
  onSave: (post: EditedPost) => void;
}) {
  const [post, setPost] = useState(initial);
  const [sw, setSw] = useState(false);
  const update = (patch: Partial<Post>) => setPost((current) => ({ ...current, ...patch }));
  const today = tanzaniaToday();
  const preview = postText(post, sw);
  const invalidDates = !!(post.starts_on && post.ends_on && post.ends_on < post.starts_on);
  const expired = !!post.ends_on && post.ends_on < today;
  const scheduled = !!post.starts_on && post.starts_on > today;
  const disabled = busy || !post.title_en.trim() || !post.body_en.trim() || invalidDates;
  function save(publish: boolean) {
    if (disabled || (publish && expired)) return;
    onSave({
      ...(post.id ? { id: post.id } : {}),
      kind: post.kind,
      title_en: post.title_en.trim(),
      body_en: post.body_en.trim(),
      title_sw: post.title_sw.trim(),
      body_sw: post.body_sw.trim(),
      is_published: publish,
      starts_on: post.starts_on,
      ends_on: post.ends_on,
      destination: post.destination,
    });
  }
  return (
    <DialogContent className="max-h-[93dvh] w-[94%] max-w-3xl gap-1 overflow-y-auto p-5 sm:p-8">
      <DialogTitle className="text-3xl font-medium">
        {initial.id ? "Edit post" : "Add post"}
      </DialogTitle>
      <DialogDescription>
        Choose News or Promo. Prices are managed separately in Categories.
      </DialogDescription>
      <form
        className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 [&_label]:grid [&_label]:gap-1.5 [&_label]:font-medium"
        onSubmit={(e) => {
          e.preventDefault();
        }}
      >
        <label>
          Type
          <select
            className="h-10 border border-input bg-white px-3"
            value={post.kind}
            onChange={(e) => update({ kind: e.target.value as Post["kind"] })}
          >
            <option value="news">News</option>
            <option value="promo">Promo</option>
          </select>
        </label>
        <label>
          Button destination
          <select
            className="h-10 border border-input bg-white px-3"
            value={post.destination}
            onChange={(e) => update({ destination: e.target.value as Post["destination"] })}
          >
            {Object.entries(destinations).map(([value, [label]]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {(["en", "sw"] as const).map((l) => {
          const title = l === "en" ? "title_en" : "title_sw";
          const body = l === "en" ? "body_en" : "body_sw";
          const lang = l === "en" ? "English" : "Kiswahili (optional)";
          return (
            <div className="grid gap-3" key={l}>
              <label>
                Headline in {lang}
                <Input
                  value={post[title]}
                  maxLength={120}
                  required={l === "en"}
                  onChange={(e) => update({ [title]: e.target.value })}
                />
              </label>
              <label>
                Details in {lang}
                <Textarea
                  rows={4}
                  maxLength={2500}
                  value={post[body]}
                  required={l === "en"}
                  onChange={(e) => update({ [body]: e.target.value })}
                />
              </label>
            </div>
          );
        })}
        <label>
          Start date
          <Input
            type="date"
            value={post.starts_on ?? ""}
            onChange={(e) => update({ starts_on: e.target.value || null })}
          />
        </label>
        <label>
          End date
          <Input
            type="date"
            min={post.starts_on ?? undefined}
            value={post.ends_on ?? ""}
            onChange={(e) => update({ ends_on: e.target.value || null })}
          />
        </label>
        <div className="text-muted-foreground sm:col-span-2">
          Both dates are optional and inclusive in Tanzania time. Blank Kiswahili fields use
          English.
          {invalidDates ? (
            <p role="alert" className="text-destructive">
              The end date must be on or after the start date.
            </p>
          ) : (
            expired && (
              <p role="alert" className="text-destructive">
                Clear or update the past end date to publish.
              </p>
            )
          )}
        </div>
        <div className="bg-secondary p-4 [overflow-wrap:anywhere] sm:col-span-2">
          <div className="mb-2 flex items-center justify-between font-medium text-primary">
            {preview.kind} preview
            <button type="button" className="cursor-pointer underline" onClick={() => setSw(!sw)}>
              {sw ? "English" : "Kiswahili"}
            </button>
          </div>
          <strong className="text-lg font-medium">{preview.title || "Your headline"}</strong>
          <p className="mt-1 max-h-28 overflow-y-auto whitespace-pre-line">{preview.body}</p>
          {post.destination && (
            <span className="mt-2 inline-flex items-center gap-2 font-medium">
              {preview.action}
              <ArrowRight size={16} />
            </span>
          )}
        </div>
        {error && (
          <p role="alert" className="text-destructive sm:col-span-2">
            The change could not be saved. Please try again.
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
          <Button type="button" variant="outline" disabled={disabled} onClick={() => save(false)}>
            {initial.is_published ? "Move to draft" : "Save draft"}
          </Button>
          <Button type="button" disabled={disabled || expired} onClick={() => save(true)}>
            {busy
              ? "Saving…"
              : scheduled
                ? "Schedule"
                : initial.is_published
                  ? "Save changes"
                  : "Publish"}
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}
