import { batchOf } from "@/lib/bulk";
import { PaymentPanel } from "@/components/PaymentPanel";
import { canDownload, ACTIVITY_POLL } from "@/lib/document-access";
import { getDocument, getOrder, recordActivity } from "@/lib/orders.functions";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Download, FileText, Lock, ZoomIn, ZoomOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DocumentView } from "@/components/docs/DocumentView";

import { catalogQuery, categoriesQuery, formatTZS } from "@/lib/queries";
import { useI18n } from "@/lib/i18n";
import { exportPagesToPdf } from "@/lib/pdf-export";
import { exportPagesToWord } from "@/lib/docx-export";

import { Progress } from "@/components/ui/progress";

import { documentFileName } from "@/lib/doc-name";

const orderQuery = (reference: string, token: string) =>
  queryOptions({
    queryKey: ["order", reference, token],
    queryFn: () => getOrder({ data: { reference, token } }),
  });

export const Route = createFileRoute("/document/$reference")({
  validateSearch: (s: Record<string, unknown>): { token: string } => ({
    token: typeof s["token"] === "string" ? s["token"] : "",
  }),
  loaderDeps: ({ search }) => ({ token: search.token }),
  loader: async ({ context, params, deps }) => {
    if (deps.token.length < 10) throw notFound();
    const [order] = await Promise.all([
      context.queryClient.ensureQueryData(orderQuery(params.reference, deps.token)),
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(catalogQuery),
    ]);
    if (!order) throw notFound();
  },
  head: () => ({
    meta: [
      { title: "Your document — MwalimuPDF" },
      { name: "robots", content: "noindex" },
      { name: "referrer", content: "no-referrer" },
      { name: "description", content: "Preview and download your generated document." },
      { property: "og:title", content: "Your document — MwalimuPDF" },
      { property: "og:description", content: "Preview and download your generated document." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  notFoundComponent: () => (
    <p className="p-10 text-center">
      Document not found. Check your link or use "Recover a purchase".
    </p>
  ),
  errorComponent: ({ error }) => (
    <p className="p-10 text-center">
      {error instanceof Error ? error.message : "Something went wrong"}
    </p>
  ),
  component: DocumentPage,
});

function DocumentPage() {
  const { reference } = Route.useParams();
  const { token } = Route.useSearch();
  const [paying, setPaying] = useState(false);
  useEffect(() => {
    setPaying(false);
  }, [reference]);
  const { t, lang } = useI18n();
  const sw = lang === "sw";
  const L = (en: string, kiswahili: string) => (sw ? kiswahili : en);
  const {
    data: o,
    refetch: refetchOrder,
    isFetching,
  } = useSuspenseQuery({
    ...orderQuery(reference, token),
    refetchInterval: (q) => (q.state.data && !canDownload(q.state.data) ? 6000 : false),
    refetchIntervalInBackground: false,
    staleTime: 0,
  });
  const { data: cats } = useSuspenseQuery(categoriesQuery);
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const batch = batchOf(o?.options);
  const [selection, setSelection] = useState({ reference, index: 0 });
  const index = reference === selection.reference ? selection.index : 0;
  const current = batch?.items[index] ?? o;
  const cat = cats.find((c) => c.id === current?.category_id);
  const allowed = !!o && canDownload(o);
  const doc = useQuery({
    queryKey: ["document-data", reference, token, allowed, index],
    queryFn: async ({ signal }) => {
      const result = await getDocument({ data: { reference, token, index }, signal });
      if (result.kind === "full") return result;
      const { renderPreview } = await import("@/components/docs/render-preview");
      return renderPreview(result.input, signal);
    },
    enabled: !!o,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });
  const unlocked = allowed && doc.data?.kind === "full";
  const preview = !allowed && doc.data?.kind === "images" ? doc.data : null;
  const hasPreview = !!preview;
  useEffect(() => {
    if (unlocked) return;
    const blockPrint = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "p") {
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", blockPrint, true);
    return () => window.removeEventListener("keydown", blockPrint, true);
  }, [unlocked]);
  const [zoom, setZoom] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState({
    percent: 0,
    stage: "Preparing document",
  });
  const [progressOpen, setProgressOpen] = useState(false);
  const docRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (allowed || (!hasPreview && !paying)) return;
    const report = () => {
      if (document.visibilityState === "visible") {
        void recordActivity({
          data: { reference, token, stage: paying ? "checkout" : "preview" },
        }).catch(() => {});
      }
    };
    report();
    const timer = window.setInterval(report, ACTIVITY_POLL);
    document.addEventListener("visibilitychange", report);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", report);
    };
  }, [allowed, hasPreview, paying, reference, token]);
  if (!o || !current)
    return (
      <p role="alert" className="p-8 text-center">
        Document unavailable.
      </p>
    );
  const check = async () => {
    const fresh = await refetchOrder();
    if (fresh.error)
      toast.error(L("Could not check payment status.", "Imeshindikana kukagua malipo."));
    else if (fresh.data && !canDownload(fresh.data))
      toast.info(
        L(
          "Waiting for the administrator to confirm payment.",
          "Inasubiri msimamizi kuthibitisha malipo.",
        ),
      );
  };

  const onDownload = async (format: "pdf" | "docx" | "zip") => {
    if (!docRef.current || !unlocked) return;
    setDownloading(true);
    setProgressOpen(true);
    setDownloadProgress({ percent: 0, stage: "Preparing document" });
    try {
      const fresh = await refetchOrder();
      if (fresh.error || !fresh.data || !canDownload(fresh.data))
        throw new Error("Payment required.");
      const filename = documentFileName(
        cat?.name_en ?? "Document",
        catalog.subjects.find((s) => s.id === current.subject_id)?.name ?? "",
        catalog.classes.find((c) => c.id === current.class_id)?.name ?? "",
        current.teacher_name,
      );
      const report = (percent: number, stage: string) => setDownloadProgress({ percent, stage });
      if (format === "zip" && batch) {
        const { downloadBatch } = await import("@/components/BatchDownload");
        await downloadBatch(batch, reference, token, report);
      } else if (format === "pdf") await exportPagesToPdf(docRef.current, filename, report);
      else await exportPagesToWord(docRef.current, filename, report);
    } catch {
      setProgressOpen(false);
      toast.error("Could not create the document. Try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="bg-muted/50 pb-10" data-free-preview={unlocked ? undefined : ""}>
      <div className="no-print mx-auto max-w-6xl px-4 py-6">
        {batch && (
          <section className="mb-4 grid min-w-0 gap-3 rounded-2xl bg-card p-5">
            <h2 className="text-xl font-semibold">
              {L("Bulk Generate Document", "Nyaraka kwa pamoja")} · {batch.items.length}{" "}
              {L("documents", "nyaraka")}
            </h2>
            <p>
              {batch.discount > 0 && (
                <>
                  {formatTZS(batch.subtotal)} · {batch.discount}% {L("off", "punguzo")} ·{" "}
                </>
              )}
              {L("Total", "Jumla")} <strong>{formatTZS(o.amount_tzs)}</strong>
            </p>
            <label className="grid min-w-0 gap-2 text-sm">
              {L("Choose a document", "Chagua hati")}
              <select
                disabled={downloading}
                value={index}
                onChange={(e) => setSelection({ reference, index: Number(e.target.value) })}
              >
                {batch.items.map((r, i) => (
                  <option value={i} key={i}>
                    {i + 1}. {r.teacher_name || L("No name", "Bila jina")} ·{" "}
                    {catalog.classes.find((c) => c.id === r.class_id)?.name} ·{" "}
                    {catalog.subjects.find((s) => s.id === r.subject_id)?.name} ·{" "}
                    {cats.find((c) => c.id === r.category_id)?.name_en}
                  </option>
                ))}
              </select>
            </label>
            {unlocked ? (
              <Button
                className="justify-self-start"
                disabled={downloading}
                onClick={() => void onDownload("zip")}
              >
                <Download />
                {L("Download all Word files", "Pakua hati zote za Word")} (ZIP)
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">
                {L(
                  "One verified Lipa Namba payment unlocks the entire order.",
                  "Lipa mara moja kwa Lipa Namba kufungua nyaraka zote baada ya uthibitisho.",
                )}
              </p>
            )}
          </section>
        )}
        <div className="grid gap-4 border-t-4 border-primary bg-card p-5 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Reference {o.reference}
            </p>
            <h1 className="text-2xl font-medium tracking-tight">
              {cat?.name_en} · {catalog.subjects.find((s) => s.id === current.subject_id)?.name} ·{" "}
              {catalog.classes.find((c) => c.id === current.class_id)?.name}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {L(
                "Return using Recover a purchase with this school and phone number",
                "Rudi kupitia Rejesha ununuzi kwa kutumia shule na namba hii",
              )}{" "}
              ({o.phone_number}).
            </p>
            {!allowed && (
              <p className="mt-2 text-sm font-medium text-primary" role="status">
                {o.payment_submitted_at
                  ? L("Awaiting payment verification", "Inasubiri uthibitisho wa malipo")
                  : L(
                      preview && preview.total !== null
                        ? `${preview.pages.length} shown · ${preview.total - preview.pages.length} hidden · Cover locked`
                        : "Free preview · Up to two watermarked pages",
                      preview && preview.total !== null
                        ? `Kurasa ${preview.pages.length} zinaonekana · ${preview.total - preview.pages.length} zimefichwa · Jalada limefungwa`
                        : "Hakiki ya bure · Hadi kurasa mbili zenye alama ya maji",
                    )}
              </p>
            )}
          </div>
          {unlocked ? (
            <div className="flex flex-wrap gap-2 max-sm:[&>button]:w-full">
              <Button size="lg" onClick={() => void onDownload("pdf")} disabled={downloading}>
                <Download /> {t("download").replace(/\s*PDF$/, "")}{" "}
                <span className="px-1.5 py-0.5 text-xs bg-file-pdf text-file-pdf-foreground">
                  PDF
                </span>
              </Button>
              <Button size="lg" onClick={() => void onDownload("docx")} disabled={downloading}>
                <FileText /> Word{" "}
                <span className="px-1.5 py-0.5 text-xs bg-file-docx text-file-docx-foreground">
                  DOCX
                </span>
              </Button>
            </div>
          ) : (
            !allowed &&
            (!paying ? (
              <Button
                size="lg"
                className="self-center px-3 max-sm:text-sm"
                onClick={() => setPaying(true)}
              >
                <Lock />
                {o.payment_submitted_at
                  ? L("View payment status", "Angalia hali ya malipo")
                  : L("Proceed to pay ", "Endelea kulipa ") + formatTZS(o.amount_tzs)}
              </Button>
            ) : (
              <Button
                size="lg"
                variant="outline"
                className="self-center"
                onClick={() => setPaying(false)}
              >
                {L("Back to preview", "Rudi kwenye hakiki")}
              </Button>
            ))
          )}
        </div>
        {paying && !allowed && (
          <PaymentPanel
            key={reference}
            amount={o.amount_tzs}
            reference={reference}
            token={token}
            provider={o.provider}
            submitted={!!o.payment_submitted_at}
            check={() => void check()}
            checking={isFetching}
          />
        )}
      </div>
      {progressOpen && (
        <aside
          aria-label={L("Download status", "Hali ya upakuaji")}
          className="no-print fixed bottom-3 right-3 z-40 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border bg-card p-4 shadow-lg"
        >
          <div className="flex items-center justify-between gap-3 text-sm font-medium">
            <span role="status">
              {downloading ? downloadProgress.stage : L("Download ready", "Upakuaji umekamilika")}
            </span>
            {downloading ? (
              <span>{downloadProgress.percent}%</span>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setProgressOpen(false)}>
                {L("Done", "Sawa")}
              </Button>
            )}
          </div>
          <Progress
            className="mt-2"
            aria-label="Download progress"
            value={downloadProgress.percent}
          />
        </aside>
      )}
      {doc.isError ? (
        <div className="mx-auto max-w-xl bg-white p-6 text-center" role="alert">
          <p>
            {L(
              "We couldn’t prepare your pages. Your reference is saved.",
              "Imeshindikana kuandaa kurasa. Kumbukumbu yako imehifadhiwa.",
            )}
          </p>
          <Button className="mt-3" onClick={() => void doc.refetch()}>
            {L("Try again", "Jaribu tena")}
          </Button>
        </div>
      ) : unlocked && doc.data?.kind === "full" ? (
        <div className="overflow-x-auto px-2" ref={docRef}>
          <DocumentView {...doc.data.props} locked={false} />
        </div>
      ) : preview ? (
        <section className="no-print print-locked mx-auto max-w-6xl px-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              {L(
                preview.total === null
                  ? "Preview shows pages 2 and 3. Pay to unlock the cover and all content pages."
                  : `Preview shows ${preview.pages.length} content ${preview.pages.length === 1 ? "page" : "pages"} without the cover. Pay to unlock the cover and ${preview.total === 1 ? "the full content page" : "all " + preview.total + " content pages"}.`,
                preview.total === null
                  ? "Hakiki inaonyesha kurasa za 2 na 3. Lipa kufungua jalada na kurasa zote."
                  : `Hakiki inaonyesha kurasa ${preview.pages.length} bila jalada. Lipa kufungua jalada na kurasa zote ${preview.total}.`,
              )}
            </p>
            <Button variant="outline" size="sm" onClick={() => setZoom((v) => !v)}>
              {zoom ? <ZoomOut /> : <ZoomIn />}
              {zoom ? L("Fit to screen", "Toshea skrini") : L("Zoom in", "Kuza")}
            </Button>
          </div>
          <div className="overflow-auto">
            {preview.pages.map((src, i) => (
              <figure
                onContextMenu={(event) => event.preventDefault()}
                key={i}
                className="mb-6 mx-auto"
                style={{
                  width: zoom ? (preview.landscape ? "1410px" : "1020px") : "100%",
                  maxWidth: !zoom && !preview.landscape ? "794px" : "none",
                }}
              >
                <figcaption className="mb-2 text-sm font-medium">
                  {L("Page ", "Ukurasa ")}
                  {i + 2}
                </figcaption>
                <img
                  src={src}
                  alt={
                    L("Watermarked preview page ", "Ukurasa wa hakiki wenye alama ya maji ") +
                    (i + 2)
                  }
                  draggable={false}
                  className="pointer-events-none block w-full select-none border bg-white"
                />
              </figure>
            ))}
          </div>
          {!paying && (
            <div className="flex justify-center">
              <Button
                size="lg"
                onClick={() => {
                  setPaying(true);
                  window.scrollTo(0, 0);
                }}
              >
                <Lock />{" "}
                {o.payment_submitted_at
                  ? L("View payment status", "Angalia hali ya malipo")
                  : L("Proceed to pay ", "Endelea kulipa ") + formatTZS(o.amount_tzs)}
              </Button>
            </div>
          )}
        </section>
      ) : (
        <div className="mx-auto max-w-4xl bg-white p-12 text-center" role="status">
          {batch && (
            <progress
              aria-label="Preparing bulk preview"
              className="mx-auto mb-4 block h-3 w-full max-w-md accent-primary"
            />
          )}
          {allowed
            ? L("Preparing your full document…", "Inaandaa hati kamili…")
            : L("Preparing your free preview…", "Inaandaa hakiki yako ya bure…")}
        </div>
      )}
    </main>
  );
}
