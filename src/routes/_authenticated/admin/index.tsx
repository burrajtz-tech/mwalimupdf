import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { logAudit } from "@/lib/audit";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { formatTZS } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: [
      { title: "Admin overview — MwalimuPDF" },
      { name: "description", content: "Review MwalimuPDF activity and totals." },
      { property: "og:title", content: "Admin overview — MwalimuPDF" },
      { property: "og:description", content: "Review MwalimuPDF activity and totals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Overview,
});

type Preset = "all" | "today" | "week" | "month" | "year" | "custom";
function rangeFor(p: Preset, from: string, to: string): { from?: string; to?: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (p === "today") return { from: start.toISOString() };
  if (p === "week") {
    const s = new Date(start);
    s.setDate(s.getDate() - ((s.getDay() + 6) % 7));
    return { from: s.toISOString() };
  }
  if (p === "month") return { from: new Date(now.getFullYear(), now.getMonth(), 1).toISOString() };
  if (p === "year") return { from: new Date(now.getFullYear(), 0, 1).toISOString() };
  if (p === "custom") {
    const r: { from?: string; to?: string } = {};
    if (from) r.from = new Date(from + "T00:00:00").toISOString();
    if (to) {
      const e = new Date(to + "T00:00:00");
      e.setDate(e.getDate() + 1);
      r.to = e.toISOString();
    }
    return r;
  }
  return {};
}

function Overview() {
  const [preset, setPreset] = useState<Preset>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const range = rangeFor(preset, from, to);
  const qc = useQueryClient();
  const wipe = useMutation({
    mutationFn: async () => {
      let q = supabase.from("document_orders").delete().not("id", "is", null);
      if (range.from) q = q.gte("created_at", range.from);
      if (range.to) q = q.lt("created_at", range.to);
      const { error } = await q;
      if (error) throw error;
      await logAudit("orders.delete", "document_orders", { preset, ...range });
    },
    onSuccess: () => {
      qc.invalidateQueries();
      toast.success("Orders deleted");
    },
    onError: () => toast.error("Could not delete orders"),
  });
  const { data } = useQuery({
    queryKey: ["admin-overview", range.from, range.to],
    queryFn: async () => {
      let q = supabase.from("document_orders").select("status, amount_tzs, created_at");
      if (range.from) q = q.gte("created_at", range.from);
      if (range.to) q = q.lt("created_at", range.to);
      const [orders, items, cats] = await Promise.all([
        q,
        supabase.from("content_items").select("id", { count: "exact", head: true }),
        supabase.from("document_categories").select("id", { count: "exact", head: true }),
      ]);
      const o = orders.data ?? [];
      return {
        generated: o.length,
        paid: o.filter((x) => x.status === "paid").length,
        exempt: o.filter((x) => x.status === "exempt").length,
        revenue: o.filter((x) => x.status === "paid").reduce((a, x) => a + x.amount_tzs, 0),
        items: items.count ?? 0,
        cats: cats.count ?? 0,
      };
    },
  });
  const cards = [
    ["Documents generated", data?.generated],
    ["Paid", data?.paid],
    ["Exempted", data?.exempt],
    ["Revenue", data ? formatTZS(data.revenue) : undefined],
    ["Content rows", data?.items],
    ["Categories", data?.cats],
  ] as const;
  const presets: [Preset, string][] = [
    ["all", "All time"],
    ["today", "Today"],
    ["week", "This week"],
    ["month", "This month"],
    ["year", "This year"],
    ["custom", "Specific dates"],
  ];
  return (
    <div className="space-y-6">
      <h1 className="page-title">Overview</h1>
      <div className="flex flex-wrap items-end gap-2">
        {presets.map(([k, l]) => (
          <Button
            key={k}
            size="sm"
            variant={preset === k ? "default" : "outline"}
            onClick={() => setPreset(k)}
          >
            {l}
          </Button>
        ))}
        {preset === "custom" && (
          <>
            <Input
              type="date"
              aria-label="From"
              className="w-40"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <Input
              type="date"
              aria-label="To"
              className="w-40"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </>
        )}
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setPreset("all");
            setFrom("");
            setTo("");
          }}
        >
          Clear filter
        </Button>
        <Button
          size="sm"
          variant="destructive"
          className="ml-auto"
          disabled={wipe.isPending || !data?.generated}
          onClick={() => {
            if (
              window.confirm(
                `Permanently delete ${data?.generated ?? 0} orders in this period? Teachers will lose access to them.`,
              )
            )
              wipe.mutate();
          }}
        >
          Delete orders in this period
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(([k, v]) => (
          <div key={k} className="border-t-2 border-primary bg-secondary px-6 py-5">
            <p className="text-sm text-muted-foreground">{k}</p>
            <p className="summary-value mt-1">{v ?? "—"}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
