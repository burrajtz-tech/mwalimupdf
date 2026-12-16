import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronLeft, ChevronRight, Megaphone, Tag, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { getLivePosts, postText } from "@/lib/announcements";
import type { Announcement } from "@/integrations/supabase/types";
import { useI18n } from "@/lib/i18n";

export function Announcements({ initial }: { initial: Announcement[] | undefined }) {
  const { lang } = useI18n();
  const sw = lang === "sw";
  const [selected, setSelected] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const [open, setOpen] = useState(false);
  const { data: posts = [] } = useQuery({
    queryKey: ["announcements", "live"],
    queryFn: () => getLivePosts(AbortSignal.timeout(5000)),
    initialData: initial,
    refetchInterval: 60_000,
    staleTime: 20_000,
    retry: false,
  });
  const index = Math.max(
    0,
    posts.findIndex((post) => post.id === selected),
  );
  const post = posts[index];
  if (dismissed || !post) return null;
  const { kind, title, body, action } = postText(post, sw);
  const Icon = post.kind === "news" ? Megaphone : Tag;
  const target = post.destination;
  const step = (offset: number) =>
    setSelected(posts[(index + offset + posts.length) % posts.length]!.id);
  return (
    <aside aria-label={sw ? "Habari na ofa" : "News and promotions"} className="news-strip">
      {posts.length > 1 && (
        <button aria-label={sw ? "Iliyopita" : "Previous announcement"} onClick={() => step(-1)}>
          <ChevronLeft size={20} />
        </button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger className="news-headline" aria-live="polite">
          <Icon size={19} strokeWidth={1.8} className="shrink-0" />
          <span>
            <span className="sr-only">{kind}. </span>
            {title}{" "}
            <span className="news-more">
              {sw ? "Soma zaidi" : "Learn more"} <ArrowRight size={16} />
            </span>
          </span>
        </DialogTrigger>
        <DialogContent className="max-h-[85dvh] w-[92%] overflow-y-auto border-t-4 border-t-primary p-7 [overflow-wrap:anywhere]">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Icon size={19} /> {kind}
          </div>
          <DialogTitle className="text-3xl font-medium">{title}</DialogTitle>
          <DialogDescription className="whitespace-pre-line text-base">{body}</DialogDescription>
          {target && (
            <Button asChild className="mt-2 justify-self-start" onClick={() => setOpen(false)}>
              {target === "recover" ? (
                <Link to="/recover">
                  {action}
                  <ArrowRight />
                </Link>
              ) : target === "tools" || target === "pricing" || target === "contact" ? (
                <Link to="/" hash={target}>
                  {action}
                  <ArrowRight />
                </Link>
              ) : (
                <Link to="/generate/$slug" params={{ slug: target }}>
                  {action}
                  <ArrowRight />
                </Link>
              )}
            </Button>
          )}
        </DialogContent>
      </Dialog>
      {posts.length > 1 && (
        <button aria-label={sw ? "Inayofuata" : "Next announcement"} onClick={() => step(1)}>
          <ChevronRight size={20} />
        </button>
      )}
      <button
        className="news-close"
        aria-label={sw ? "Funga habari na ofa" : "Dismiss announcements"}
        onClick={() => setDismissed(true)}
      >
        <X size={18} />
      </button>
    </aside>
  );
}
