import { batchOf } from "@/lib/bulk";
import { localPreview } from "@/lib/environment";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { canDownload, orderStage } from "@/lib/document-access";
import { MOBILE_NETWORKS } from "@/lib/payment-methods";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatTZS, adminSettingsQuery, catalogQuery, categoriesQuery } from "@/lib/queries";
import { logAudit } from "@/lib/audit";
import { orderArrived, orderSmsMessage, smsHref } from "@/lib/admin-orders";

export const Route = createFileRoute("/_authenticated/admin/orders")({
  head: () => ({
    meta: [
      { title: "Document orders — MwalimuPDF" },
      { name: "description", content: "Review teacher document orders." },
      { property: "og:title", content: "Document orders — MwalimuPDF" },
      { property: "og:description", content: "Review teacher document orders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Orders,
});

function Orders() {
  const qc = useQueryClient();
  const settings = useQuery(adminSettingsQuery);
  const catalog = useQuery(catalogQuery);
  const categories = useQuery(categoriesQuery);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-orders"],
    staleTime: 5_000,
    refetchOnWindowFocus: false,
    refetchInterval: 8_000,
    refetchIntervalInBackground: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("document_orders")
        .select(
          "id, reference, options, teacher_name, school_name, phone_number, user_id, provider, status, amount_tzs, created_at, previewed_at, checkout_at, payment_submitted_at, payment_reference, document_categories(name_en), subjects(name), classes(name)",
        )
        .order("latest_activity_at", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });
  type Order = NonNullable<typeof data>[number];
  type Approval = { order: Order; status: "paid" | "exempt" };
  const [approval, setApproval] = useState<Approval | null>(null);
  const seen = useRef<Set<string> | null>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!data) return;
    if (seen.current) {
      const fresh = data.filter((o) => !seen.current!.has(o.id));
      fresh.forEach((o) => toast.info(`New preview · ${o.reference} · ${o.teacher_name}`));
    }
    seen.current = new Set(data.map((o) => o.id));
  }, [data]);
  const setStatus = useMutation({
    mutationFn: async ({ order, status }: Approval) => {
      const update = supabase
        .from("document_orders")
        .update({
          status,
          paid_at: status === "paid" ? new Date().toISOString() : null,
          ...(order.provider === "demo" ? { provider: "manual" } : {}),
        })
        .eq("id", order.id)
        .eq("status", "pending");
      // Reject a stale verification if the teacher corrected the transaction ID.
      const unchanged = order.payment_reference
        ? update.eq("payment_reference", order.payment_reference)
        : update.is("payment_reference", null);
      const { error } = await unchanged.select("id").single();
      if (error)
        throw new Error(
          error.code === "23505"
            ? "This transaction ID has already been used for another paid document."
            : "The order could not be changed. Refresh and check its current payment details.",
        );
      await logAudit("order." + status, "document_orders", {
        id: order.id,
        reference: order.reference,
        status,
      });
    },
    onSuccess: (_, { order, status }) => {
      setApproval(null);
      toast.success(order.reference + " marked " + status);
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
      void qc.invalidateQueries({ queryKey: ["audit"] });
      void qc.invalidateQueries({ queryKey: ["my-orders"] });
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });
  const sendSms = async (o: NonNullable<typeof data>[number]) => {
    const body = orderSmsMessage(
      {
        teacherName: o.teacher_name,
        phoneNumber: o.phone_number,
        schoolName: o.school_name,
        reference: o.reference,
      },
      settings.data?.teacher_sms_template,
    );
    if (localPreview) {
      toast.info(body, { duration: 10000 });
      return;
    }
    try {
      await navigator.clipboard.writeText(body);
    } catch {
      /* clipboard blocked: the SMS app still opens with the text */
    }
    window.location.href = smsHref(o.phone_number, body);
    toast.success("SMS copied — your SMS app is opening with the message and the download link.");
  };
  const all = data ?? [];
  const active = (o: Order) =>
    !canDownload(o) && !!o.previewed_at && Date.now() - Date.parse(o.previewed_at) < 60000;
  const groups = [
    { label: "All", match: (_o: Order) => true },
    { label: "Previews", match: (o: Order) => !!o.previewed_at && !canDownload(o) },
    { label: "Checkout", match: (o: Order) => orderStage(o) === "Checkout started" },
    { label: "Verify payment", match: (o: Order) => orderStage(o) === "Verify payment" },
    { label: "Paid", match: (o: Order) => orderStage(o) === "Paid" },
    { label: "Exempt", match: (o: Order) => o.status === "exempt" },
  ];
  const matches = groups.find((g) => g.label === filter)!.match;
  const term = query.toLowerCase().replace(/\s/g, "");
  const rows = all.filter(
    (o) =>
      matches(o) &&
      [
        o.teacher_name,
        o.school_name,
        o.phone_number,
        o.reference,
        o.payment_reference,
        o.subjects?.name,
        batchOf(o.options)
          ?.items.map((r) => r.teacher_name)
          .join(" "),
      ]
        .join(" ")
        .toLowerCase()
        .replace(/\s/g, "")
        .includes(term),
  );
  const showApproval = (order: Order, status: Approval["status"]) => {
    setStatus.reset();
    setApproval({ order, status });
  };
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Orders &amp; previews</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Active previews in the last minute · {all.filter(active).length} · Updates every 8
            seconds
          </p>
        </div>
        <Input
          type="search"
          aria-label="Search orders"
          className="max-w-sm"
          placeholder="Name, school, phone or reference"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        {groups.map((g) => (
          <Button
            key={g.label}
            size="sm"
            aria-pressed={filter === g.label}
            variant={filter === g.label ? "default" : "outline"}
            onClick={() => setFilter(g.label)}
          >
            {g.label} <span className="opacity-75">{all.filter(g.match).length}</span>
          </Button>
        ))}
      </div>
      {isLoading ? (
        <p role="status">Loading orders…</p>
      ) : isError ? (
        <p role="alert">
          Could not load orders.{" "}
          <Button variant="link" onClick={() => void refetch()}>
            Retry
          </Button>
        </p>
      ) : (
        <>
          <div className="hidden grid-cols-[1.1fr_1.15fr_1fr_0.7fr_1fr] gap-4 bg-secondary px-4 py-3 text-sm font-semibold lg:grid">
            <span>Teacher</span>
            <span>Document</span>
            <span>Activity</span>
            <span>Amount</span>
            <span>Actions</span>
          </div>
          <ul className="divide-y border-y">
            {rows.map((o) => {
              const stage = orderStage(o);
              const batch = batchOf(o.options);
              const seenAt = o.previewed_at && orderArrived(o.previewed_at);
              const network = MOBILE_NETWORKS.find((n) => n.id === o.provider)?.name;
              return (
                <li
                  key={o.id}
                  data-order={o.reference}
                  className="grid gap-4 py-5 text-sm [overflow-wrap:anywhere] sm:grid-cols-2 lg:grid-cols-[1.1fr_1.15fr_1fr_0.7fr_1fr] lg:px-4"
                >
                  <div>
                    <p className="font-semibold">{o.teacher_name}</p>
                    <p>{o.school_name}</p>
                    <a
                      href={"tel:" + o.phone_number}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {o.phone_number}
                    </a>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {o.user_id ? "Signed-in teacher" : "Guest"}
                    </p>
                  </div>
                  <div>
                    <p className="font-medium">
                      {batch
                        ? (batch.mode === "school" ? "School" : "Teacher") +
                          " bulk · " +
                          batch.items.length +
                          " documents"
                        : o.document_categories?.name_en}
                    </p>
                    {batch ? (
                      <details>
                        <summary className="cursor-pointer text-primary">
                          {formatTZS(batch.subtotal)} ·{" "}
                          {batch.discount ? batch.discount + "% off" : "Full price"}
                        </summary>
                        <ul className="max-h-60 space-y-2 overflow-auto py-2">
                          {batch.items.map((item, i) => (
                            <li key={i}>
                              {item.teacher_name} ·{" "}
                              {catalog.data?.classes.find((c) => c.id === item.class_id)?.name} ·{" "}
                              {catalog.data?.subjects.find((s) => s.id === item.subject_id)?.name} ·{" "}
                              {categories.data?.find((c) => c.id === item.category_id)?.name_en}
                            </li>
                          ))}
                        </ul>
                      </details>
                    ) : (
                      <p>
                        {o.subjects?.name} · {o.classes?.name}
                      </p>
                    )}
                    <p className="mt-1 font-mono text-xs">{o.reference}</p>
                    <p className="text-xs text-muted-foreground">
                      {orderArrived(o.created_at).exact}
                    </p>
                  </div>
                  <div>
                    <p
                      className={
                        stage === "Verify payment"
                          ? "inline-block bg-primary px-2 py-1 font-medium text-white"
                          : "font-medium text-primary"
                      }
                    >
                      {stage}
                    </p>
                    {seenAt && (
                      <p className="mt-1 text-xs text-muted-foreground" title={seenAt.exact}>
                        Preview {seenAt.relative}
                      </p>
                    )}
                    {o.checkout_at && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Checkout {orderArrived(o.checkout_at).relative}
                      </p>
                    )}
                    {o.payment_reference && (
                      <p className="mt-2 text-xs">
                        Transaction ID
                        <br />
                        <b className="font-mono text-sm">{o.payment_reference}</b>
                      </p>
                    )}
                    {o.payment_submitted_at && (
                      <p className="text-xs text-muted-foreground">
                        {orderArrived(o.payment_submitted_at).exact}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold">{formatTZS(o.amount_tzs)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {o.provider === "demo" ? "Previous test" : (network ?? o.provider)}
                    </p>
                  </div>
                  <div className="flex flex-wrap content-start gap-2 sm:col-span-2 lg:col-span-1">
                    {o.status === "pending" && (
                      <>
                        <Button size="sm" onClick={() => showApproval(o, "paid")}>
                          Mark paid
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => showApproval(o, "exempt")}
                        >
                          Exempt
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="outline" onClick={() => sendSms(o)}>
                      {localPreview ? "Preview SMS" : "SMS teacher"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          {!rows.length && (
            <p className="py-8 text-center text-muted-foreground">No matching orders.</p>
          )}
        </>
      )}
      <Dialog
        open={!!approval}
        onOpenChange={(open) => {
          if (!open && !setStatus.isPending) setApproval(null);
        }}
      >
        {approval && (
          <DialogContent className="w-[94%] [overflow-wrap:anywhere]">
            <DialogTitle>
              {approval.status === "paid" ? "Confirm payment received" : "Grant free access?"}
            </DialogTitle>
            <DialogDescription>
              {approval.status === "paid"
                ? "Check your merchant statement before unlocking the full document. A submitted transaction ID alone does not confirm payment."
                : "This lets the teacher download the full document without payment. The exemption will be logged."}
            </DialogDescription>
            <div className="space-y-1 bg-secondary p-4 text-sm">
              <p className="font-semibold">
                {approval.order.teacher_name} · {approval.order.phone_number}
              </p>
              <p>{approval.order.school_name}</p>
              <p>
                {approval.order.reference} · {formatTZS(approval.order.amount_tzs)}
              </p>
              <p>Transaction ID · {approval.order.payment_reference ?? "Not submitted"}</p>
            </div>
            {setStatus.isError && (
              <p role="alert" className="text-sm text-destructive">
                {setStatus.error.message}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                disabled={setStatus.isPending}
                onClick={() => setApproval(null)}
              >
                Cancel
              </Button>
              <Button disabled={setStatus.isPending} onClick={() => setStatus.mutate(approval)}>
                {approval.status === "paid" ? "Confirm payment" : "Confirm exemption"}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
