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
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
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
  const cat = cats.find((c) => c.id === o?.category_id);
  const allowed = !!o && canDownload(o);
  const doc = useQuery({
    queryKey: ["document-data", reference, token, allowed],
    queryFn: () => getDocument({ data: { reference, token } }),
    enabled: !!o,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });
  const unlocked = allowed && doc.data?.kind === "full";
  const preview = !allowed && doc.data?.kind === "preview" ? doc.data : null;
  const hasPreview = !!preview;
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
  if (!o)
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

  const onDownload = async (format: "pdf" | "docx") => {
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
        catalog.subjects.find((s) => s.id === o.subject_id)?.name ?? "",
        catalog.classes.find((c) => c.id === o.class_id)?.name ?? "",
        o.teacher_name,
      );
      const report = (percent: number, stage: string) => setDownloadProgress({ percent, stage });
      if (format === "pdf") await exportPagesToPdf(docRef.current, filename, report);
      else await exportPagesToWord(docRef.current, filename, report);
    } catch {
      setProgressOpen(false);
      toast.error("Could not create the document. Try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="bg-muted/50 pb-10">
      <div className="no-print mx-auto max-w-6xl px-4 py-6">
        <div className="grid gap-4 border-t-4 border-primary bg-card p-5 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Reference {o.reference}
            </p>
            <h1 className="text-2xl font-medium tracking-tight">
              {cat?.name_en} · {catalog.subjects.find((s) => s.id === o.subject_id)?.name} ·{" "}
              {catalog.classes.find((c) => c.id === o.class_id)?.name}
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
                      "Free preview · Up to two watermarked pages",
                      "Hakiki ya bure · Hadi kurasa mbili zenye alama ya maji",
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
      <Dialog
        open={progressOpen}
        onOpenChange={(open) => {
          if (!downloading) setProgressOpen(open);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogTitle>{downloading ? "Preparing download" : "Download ready"}</DialogTitle>
          <DialogDescription role="status">{downloadProgress.stage}</DialogDescription>
          <Progress aria-label="Download progress" value={downloadProgress.percent} />
          <p className="text-right text-sm text-muted-foreground">{downloadProgress.percent}%</p>
          {!downloading && <Button onClick={() => setProgressOpen(false)}>Done</Button>}
        </DialogContent>
      </Dialog>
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
                "Payment unlocks the cover, all pages and PDF and Word downloads.",
                "Malipo yanafungua jalada, kurasa zote na upakuaji wa PDF na Word.",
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
                key={i}
                className="mb-6 mx-auto"
                style={{
                  width: zoom ? (preview.landscape ? "1410px" : "1020px") : "100%",
                  maxWidth: !zoom && !preview.landscape ? "794px" : "none",
                }}
              >
                <figcaption className="mb-2 text-sm font-medium">
                  {L("Page ", "Ukurasa ")}
                  {i + 1}
                </figcaption>
                <img
                  src={src}
                  alt={
                    L("Watermarked preview page ", "Ukurasa wa hakiki wenye alama ya maji ") +
                    (i + 1)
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
          {allowed
            ? L("Preparing your full document…", "Inaandaa hati kamili…")
            : L("Preparing your free preview…", "Inaandaa hakiki yako ya bure…")}
        </div>
      )}
    </main>
  );
}
