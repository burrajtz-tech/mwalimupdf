import { ClassFilter } from "@/components/ClassFilter";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Download, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { catalogQuery } from "@/lib/queries";
import {
  parseWeeklyWorkbook,
  templateSheets,
  contentSheets,
  type WorkbookImport,
  type SheetCells,
} from "@/lib/weekly-workbook";
import type { Json } from "@/integrations/supabase/types";
import { logAudit } from "@/lib/audit";

export const Route = createFileRoute("/_authenticated/admin/content")({
  head: () => ({
    meta: [
      { title: "Curriculum workbooks — MwalimuPDF" },
      {
        name: "description",
        content: "Manage class worksheets and publish subject curriculum workbooks.",
      },
      { property: "og:title", content: "Curriculum workbooks — MwalimuPDF" },
      {
        property: "og:description",
        content: "Manage registered subject content and lesson settings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Content,
});
function Content() {
  const qc = useQueryClient();
  const { data: catalog } = useQuery(catalogQuery);
  const [grade, setGrade] = useState("");
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState<{
    subject: string;
    name: string;
    file: string;
    result: WorkbookImport;
  } | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  const [deleteSubject, setDeleteSubject] = useState<
    NonNullable<typeof catalog>["subjects"][number] | null
  >(null);
  const coverage = useQuery({
    queryKey: ["coverage"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("content_items")
        .select("subject_id,class_id,language");
      if (error) throw error;
      return data;
    },
  });
  const configs = useQuery({
    queryKey: ["periods-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("period_configs").select("*");
      if (error) throw error;
      return data;
    },
  });
  const template = async (subject: NonNullable<typeof catalog>["subjects"][number]) => {
    try {
      const XLSX = await import("xlsx");
      const classes =
        catalog?.classes.filter((c) => subject.registered_class_ids.includes(c.id)) ?? [];
      const sheets = templateSheets(
        subject,
        classes,
        configs.data?.filter((cfg) => cfg.subject_id === subject.id) ?? [],
      );
      const wb = XLSX.utils.book_new();
      for (const [name, rows] of Object.entries(sheets)) {
        const ws = XLSX.utils.aoa_to_sheet(rows);
        ws["!cols"] = Array.from(
          { length: name === "START.HERE" ? 5 : (rows[0]?.length ?? 30) },
          () => ({ wch: 36 }),
        );
        XLSX.utils.book_append_sheet(wb, ws, name);
      }
      XLSX.writeFile(
        wb,
        `${subject.name.toLowerCase().replace(/\s+/g, "-")}-subject-template.xlsx`,
      );
    } catch {
      toast.error("Could not download the template.");
    }
  };
  const [exporting, setExporting] = useState<string | null>(null);
  const exportContent = async (subject: NonNullable<typeof catalog>["subjects"][number]) => {
    setExporting(subject.id);
    try {
      const { data, error } = await supabase
        .from("content_items")
        .select("*")
        .eq("subject_id", subject.id)
        .order("sequence_order");
      if (error) throw error;
      if (!data.length) {
        toast.error("No uploaded content for this subject yet.");
        return;
      }
      const XLSX = await import("xlsx");
      const classes =
        catalog?.classes.filter((c) => subject.registered_class_ids.includes(c.id)) ?? [];
      const wb = XLSX.utils.book_new();
      for (const [name, rows] of Object.entries(
        contentSheets(
          subject,
          classes,
          configs.data?.filter((cfg) => cfg.subject_id === subject.id) ?? [],
          data,
        ),
      )) {
        const ws = XLSX.utils.aoa_to_sheet(rows);
        ws["!cols"] = Array.from(
          { length: name === "START.HERE" ? 5 : (rows[0]?.length ?? 30) },
          () => ({ wch: 36 }),
        );
        XLSX.utils.book_append_sheet(wb, ws, name);
      }
      XLSX.writeFile(
        wb,
        `${subject.name.toLowerCase().replace(/\s+/g, "-")}-uploaded-content.xlsx`,
      );
    } catch {
      toast.error("Could not download the content.");
    } finally {
      setExporting(null);
    }
  };
  const onFile = async (file: File, subject: NonNullable<typeof catalog>["subjects"][number]) => {
    setReading(subject.id);
    try {
      const XLSX = await import("xlsx");
      const wb = XLSX.read(await file.arrayBuffer());
      const sheets: SheetCells = {};
      for (const name of wb.SheetNames) {
        const ws = wb.Sheets[name];
        if (ws) sheets[name] = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "" });
      }
      const classes =
        catalog?.classes.filter((c) => subject.registered_class_ids.includes(c.id)) ?? [];
      setPreview({
        subject: subject.id,
        name: subject.name,
        file: file.name,
        result: parseWeeklyWorkbook(sheets, subject.name, classes),
      });
    } catch {
      toast.error("Could not read this Excel workbook.");
    } finally {
      setReading(null);
    }
  };
  const deleteContent = useMutation({
    mutationFn: async (subject: NonNullable<typeof catalog>["subjects"][number]) => {
      const { error } = await supabase.from("content_items").delete().eq("subject_id", subject.id);
      if (error) throw error;
      await logAudit("content.delete", "content_items", {
        subject_id: subject.id,
        subject: subject.name,
      });
    },
    onSuccess: (_d, subject) => {
      toast.success(`Deleted uploaded content for ${subject.name}`);
      setDeleteSubject(null);
      for (const key of ["content", "coverage", "coverage-counts"])
        void qc.invalidateQueries({ queryKey: [key] });
    },
    onError: () => toast.error("Could not delete the uploaded content."),
  });
  const publish = useMutation({
    mutationFn: async () => {
      if (!preview || preview.result.errors.length)
        throw new Error("Resolve workbook errors first.");
      const { data, error } = await supabase.rpc("publish_subject_workbook", {
        p_subject: preview.subject,
        p_payload: {
          classes: preview.result.classes,
          metadata: preview.result.metadata,
        } as unknown as Json,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (n) => {
      toast.success(
        `Published ${n} curriculum rows across ${preview?.result.classes.length ?? 0} classes`,
      );
      setPreview(null);
      for (const key of [
        "catalog",
        "content",
        "coverage",
        "coverage-counts",
        "period",
        "periods-all",
      ])
        void qc.invalidateQueries({ queryKey: [key] });
    },
    onError: (e) =>
      toast.error(
        e instanceof Error ? e.message : "Could not publish. Existing content is unchanged.",
      ),
  });
  return (
    <div className="space-y-4">
      <h1 className="page-title">Content</h1>
      <p className="text-sm text-muted-foreground">
        Upload a syllabus workbook, a standardized 29-column workbook or a weekly template. In
        syllabus workbooks, each activity appears once. The calendar distributes the planned periods
        across teaching weeks.
      </p>
      <div className="flex flex-wrap gap-3">
        <ClassFilter classes={catalog?.classes} value={grade} onChange={setGrade} />
        <Input
          aria-label="Find subject workbook"
          placeholder="Find subject…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
      </div>
      <div className="overflow-x-auto border rounded-md">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th className="p-3">Subject</th>
              <th className="p-3">Level</th>
              <th className="p-3">Registered classes / content</th>
              <th className="p-3">Workbook</th>
            </tr>
          </thead>
          <tbody>
            {catalog?.subjects
              .filter(
                (s) =>
                  (!grade || s.registered_class_ids.includes(grade)) &&
                  s.name.toLowerCase().includes(search.toLowerCase()),
              )
              .map((s) => {
                const classes = catalog.classes.filter((c) =>
                  s.registered_class_ids.includes(c.id),
                );
                return (
                  <tr key={s.id} className="border-t" data-subject={s.name}>
                    <td className="p-3 align-top font-medium">
                      {s.name}
                      <span className="block text-xs text-muted-foreground">{s.code}</span>
                    </td>
                    <td className="p-3 align-top">
                      {[...new Set(classes.map((c) => c.level))].join(", ")}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {classes.map((c) => {
                          const rows =
                            coverage.data?.filter(
                              (r) => r.subject_id === s.id && r.class_id === c.id,
                            ) ?? [];
                          return (
                            <span
                              key={c.id}
                              className={rows.length ? "text-foreground" : "text-muted-foreground"}
                            >
                              {c.name}{" "}
                              <span className="text-xs">
                                ({rows.length} rows
                                {rows.some((r) => r.language === "sw") ? " · SW" : ""})
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="p-3 align-top">
                      <div className="flex flex-wrap gap-2 whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!classes.length || !configs.data}
                          aria-label={`Download ${s.name} template`}
                          onClick={() => void template(s)}
                        >
                          <Download className="size-4" />
                          Template{" "}
                          <span className="rounded bg-file-xlsx px-1.5 py-0.5 text-xs text-file-xlsx-foreground">
                            XLSX
                          </span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={
                            !classes.length ||
                            !configs.data ||
                            exporting === s.id ||
                            !coverage.data?.some((r) => r.subject_id === s.id)
                          }
                          aria-label={`Download ${s.name} uploaded content`}
                          onClick={() => void exportContent(s)}
                        >
                          <Download className="size-4" />
                          {exporting === s.id ? "Preparing…" : "Content"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!classes.length || reading === s.id}
                          aria-label={`Upload ${s.name} workbook`}
                          onClick={() => document.getElementById(`upload-${s.id}`)?.click()}
                        >
                          <Upload className="size-4" />
                          {reading === s.id ? "Reading…" : "Upload"}
                        </Button>
                        <input
                          id={`upload-${s.id}`}
                          aria-label={`${s.name} workbook file`}
                          type="file"
                          accept=".xlsx,.xls"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void onFile(f, s);
                            e.target.value = "";
                          }}
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          disabled={!coverage.data?.some((r) => r.subject_id === s.id)}
                          aria-label={`Delete ${s.name} uploaded content`}
                          onClick={() => setDeleteSubject(s)}
                        >
                          <Trash2 className="size-4" />
                          Delete content
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
      <Dialog
        open={!!preview}
        onOpenChange={(v) => {
          if (!v && !publish.isPending) setPreview(null);
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{preview?.name} workbook review</DialogTitle>
          </DialogHeader>
          {preview && (
            <>
              <p className="break-all text-sm text-muted-foreground">{preview.file}</p>
              <div className="space-y-2">
                {preview.result.classes.map((c, index) => (
                  <div
                    key={c.class_id}
                    className="flex flex-wrap items-center justify-between gap-2 border-b pb-2"
                  >
                    <div>
                      <p className="font-medium">
                        {c.class_name} · {c.rows.length} curriculum rows
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {c.periods_per_week} periods/week · {c.period_minutes} min/period
                      </p>
                    </div>
                    <select
                      aria-label={`${c.class_name} document language`}
                      className="h-9 rounded-md border bg-background px-2 text-sm"
                      value={c.language}
                      onChange={(e) =>
                        setPreview({
                          ...preview,
                          result: {
                            ...preview.result,
                            classes: preview.result.classes.map((cl, i) =>
                              i === index
                                ? { ...cl, language: e.target.value === "sw" ? "sw" : "en" }
                                : cl,
                            ),
                          },
                        })
                      }
                    >
                      <option value="en">English</option>
                      <option value="sw">Kiswahili</option>
                    </select>
                  </div>
                ))}
              </div>
              {!!preview.result.warnings.length && (
                <ul className="text-sm text-muted-foreground">
                  {preview.result.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              )}
              {!!preview.result.errors.length && (
                <div role="alert" className="text-sm text-destructive">
                  <p className="font-semibold">
                    {preview.result.errors.length} errors — nothing will be replaced
                  </p>
                  <ul className="max-h-52 overflow-auto list-disc pl-5">
                    {preview.result.errors.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-sm">
                Publishing replaces the filled classes shown above; blank or missing worksheets keep
                their existing content.
              </p>
              <Button
                disabled={
                  publish.isPending ||
                  !!preview.result.errors.length ||
                  !preview.result.classes.length
                }
                onClick={() => publish.mutate()}
              >
                {publish.isPending ? "Publishing…" : "Publish workbook"}
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={!!deleteSubject}
        onOpenChange={(open) => {
          if (!open && !deleteContent.isPending) setDeleteSubject(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteSubject?.name} uploaded content?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the uploaded Excel content for every registered class in this
              subject. Documents already purchased with this content will no longer display those
              rows. Download the Content workbook first if you need a copy.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteContent.isPending}>Keep content</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteContent.isPending}
              onClick={() => {
                if (deleteSubject) deleteContent.mutate(deleteSubject);
              }}
            >
              {deleteContent.isPending ? "Deleting…" : "Delete content"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
