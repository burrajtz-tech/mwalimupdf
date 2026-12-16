import { localPreview } from "@/lib/environment";
import { ClassFilter } from "@/components/ClassFilter";
import { classification, groups, type Group } from "@/lib/curriculum";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { catalogQuery } from "@/lib/queries";
import { logAudit } from "@/lib/audit";
import { type Level } from "@/lib/subject-levels";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { generateSyllabus } from "@/lib/syllabus.functions";

export const Route = createFileRoute("/_authenticated/admin/subjects")({
  head: () => ({
    meta: [
      { title: "Subject registration — MwalimuPDF" },
      { name: "description", content: "Register subjects, school levels and classes." },
      { property: "og:title", content: "Subject registration — MwalimuPDF" },
      { property: "og:description", content: "Manage curriculum subject registrations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Subjects,
});

function Subjects() {
  const qc = useQueryClient();
  const { data: catalog } = useQuery(catalogQuery);
  const coverage = useQuery({
    queryKey: ["coverage-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("content_items")
        .select("subject_id, class_id, language");
      if (error) throw error;
      const m = new Map<string, number>();
      for (const r of data)
        m.set(`${r.subject_id}:${r.class_id}`, (m.get(`${r.subject_id}:${r.class_id}`) ?? 0) + 1);
      return m;
    },
  });
  const [gradeId, setGradeId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [showAll, setShowAll] = useState(false);
  const activeId = gradeId ?? catalog?.classes[0]?.id ?? "";
  const columns = catalog?.classes.filter((c) => !activeId || c.id === activeId) ?? [];
  const grade = activeId ? columns[0] : undefined;
  const records =
    catalog?.subjects.map((s) => {
      const row = grade && classification(s.name, grade.name);
      const on = !activeId || s.registered_class_ids.includes(activeId);
      const group = row?.group ?? "school";
      return { s, on, group, row };
    }) ?? [];
  const assigned = records.filter((item) => item.on);
  const visible = records.filter(
    ({ s, on, row, group }) =>
      (showAll || on) &&
      (!filter || filter === group) &&
      [s.name, s.code, row?.alias, row?.field].some((v) =>
        v?.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
  if (grade) {
    const priority = Object.keys(groups);
    visible.sort((a, b) => priority.indexOf(a.group) - priority.indexOf(b.group));
  }
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [level, setLevel] = useState<Level>("O-Level");
  const [classIds, setClassIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<{
    id: string;
    name: string;
    code: string;
    registered_class_ids: string[];
  } | null>(null);
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [bulk, setBulk] = useState<{ done: number; total: number } | null>(null);
  const gen = useServerFn(generateSyllabus);
  const refresh = () => {
    const updated = qc.invalidateQueries({ queryKey: ["catalog"] });
    void qc.invalidateQueries({ queryKey: ["coverage-counts"] });
    void qc.invalidateQueries({ queryKey: ["coverage"] });
    void qc.invalidateQueries({ queryKey: ["content"] });
    void qc.invalidateQueries({ queryKey: ["period"] });
    return updated;
  };

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("subjects")
        .insert({ name: name.trim(), code: code.trim() || null, registered_class_ids: classIds });
      if (error) throw error;
      await logAudit("subject.create", "subjects", { name });
    },
    onSuccess: () => {
      toast.success("Subject added");
      setGradeId(classIds[0] ?? "");
      setQuery("");
      setFilter("");
      setName("");
      setCode("");
      setClassIds([]);
      refresh();
    },
    onError: () => toast.error("Could not add the subject"),
  });
  const save = useMutation({
    mutationFn: async (s: {
      id: string;
      name: string;
      code: string;
      registered_class_ids: string[];
    }) => {
      const { error } = await supabase
        .from("subjects")
        .update({
          name: s.name.trim(),
          code: s.code.trim() || null,
          registered_class_ids: s.registered_class_ids,
        })
        .eq("id", s.id);
      if (error) throw error;
    },
    onSuccess: () => {
      setEditing(null);
      refresh();
    },
    onError: () => toast.error("Could not save"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("subjects").delete().eq("id", id);
      if (error) throw error;
      await logAudit("subject.delete", "subjects", { id });
    },
    onSuccess: () => {
      toast.success("Subject removed");
      refresh();
    },
    onError: () =>
      toast.error(
        "This subject has existing purchases and cannot be deleted. Turn its classes off instead to preserve purchased documents.",
      ),
  });

  const toggleClass = useMutation({
    mutationFn: async ({ id, classes }: { id: string; classes: string[] }) => {
      const { error } = await supabase
        .from("subjects")
        .update({ registered_class_ids: classes })
        .eq("id", id);
      if (error) throw error;
      await logAudit("subject.classes", "subjects", { id, classes });
    },
    onSuccess: refresh,
    onError: () => toast.error("Could not change class availability"),
  });

  const runOne = async (subjectId: string, classId: string, replace: boolean) => {
    const key = `${subjectId}:${classId}`;
    setBusy((b) => new Set(b).add(key));
    try {
      await gen({ data: { subject_id: subjectId, class_id: classId, replace } });
    } finally {
      setBusy((b) => {
        const n = new Set(b);
        n.delete(key);
        return n;
      });
    }
  };
  const generateOne = async (subjectId: string, classId: string, replace: boolean) => {
    try {
      await runOne(subjectId, classId, replace);
      toast.success("Content generated and published");
    } catch {
      toast.error("Could not generate content. Try again.");
    }
    refresh();
  };
  const fillAll = async () => {
    if (!catalog) return;
    const jobs = catalog.subjects.flatMap((s) =>
      catalog.classes
        .filter(
          (c) => s.registered_class_ids.includes(c.id) && !coverage.data?.get(`${s.id}:${c.id}`),
        )
        .map((c) => [s.id, c.id] as const),
    );
    if (!jobs.length) {
      toast.info("Every subject and class already has content");
      return;
    }
    setBulk({ done: 0, total: jobs.length });
    let failed = 0;
    const queue = [...jobs];
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        for (let j = queue.shift(); j; j = queue.shift()) {
          try {
            await runOne(j[0], j[1], false);
          } catch {
            failed++;
          }
          setBulk((b) => b && { ...b, done: b.done + 1 });
          refresh();
        }
      }),
    );
    setBulk(null);
    if (failed)
      toast.error(`${failed} could not be generated. Press the button again to retry them.`);
    else toast.success("All missing content generated");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Subjects by class</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tanzania Mainland · {catalog?.classes.length ?? 0} classes ·{" "}
            {catalog?.subjects.length ?? 0} catalog entries
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/admin/content">Manage workbooks</Link>
        </Button>
      </div>
      <details className="rounded-xl border bg-card p-4">
        <summary className="cursor-pointer text-sm font-semibold">Add a subject</summary>
        <form
          className="mt-4 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim().length >= 2 && classIds.length) add.mutate();
          }}
        >
          <label className="grid gap-1 text-sm">
            Subject name
            <Input
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Biology"
            />
          </label>
          <label className="grid gap-1 text-sm">
            Code
            <Input
              value={code}
              maxLength={12}
              onChange={(e) => setCode(e.target.value)}
              placeholder="BIO"
              className="w-28"
            />
          </label>
          <label className="grid gap-1 text-sm">
            School level
            <select
              aria-label="Subject school level"
              value={level}
              onChange={(e) => {
                setLevel(e.target.value as Level);
                setClassIds([]);
              }}
              className="h-9 rounded-md border bg-background px-3"
            >
              {["Primary", "O-Level", "A-Level"].map((lv) => (
                <option key={lv}>{lv}</option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-3 basis-full">
            {catalog?.classes
              .filter((c) => c.level === level)
              .map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    aria-label={`Register ${c.name}`}
                    checked={classIds.includes(c.id)}
                    onCheckedChange={(v) =>
                      setClassIds(v ? [...classIds, c.id] : classIds.filter((id) => id !== c.id))
                    }
                  />
                  {c.name}
                </label>
              ))}
          </div>
          <Button
            type="submit"
            disabled={add.isPending || name.trim().length < 2 || !classIds.length}
          >
            Add subject
          </Button>
        </form>
      </details>

      {!localPreview && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold">Ready-made syllabus content</p>
            <p className="text-muted-foreground">
              {localPreview
                ? "Automatic drafting is off in the local preview. Use Content to upload a workbook."
                : "Fills every subject and class that has no content yet, following the TIE syllabus. Your Excel uploads always replace it."}
            </p>
          </div>
          <Button onClick={() => void fillAll()} disabled={localPreview || !!bulk}>
            {bulk ? `Generating ${bulk.done}/${bulk.total}…` : "Fill all missing content"}
          </Button>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="space-y-3 p-4">
          <div className="grid items-center gap-3 sm:grid-cols-[12rem_1fr_auto]">
            <ClassFilter
              classes={catalog?.classes}
              value={activeId}
              onChange={(v) => {
                setGradeId(v);
                setFilter("");
                setShowAll(false);
                setQuery("");
                setEditing(null);
              }}
            />
            <Input
              aria-label="Find subject"
              placeholder="Search subjects, codes or fields…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {!!grade && (
              <select
                aria-label="Subject group"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="h-9 min-w-0 rounded-md border bg-background px-3 text-sm"
              >
                <option value="">All groups</option>
                {(Object.keys(groups) as Group[]).map((g) => {
                  const count = assigned.filter((r) => r.group === g).length;
                  return count || filter === g ? (
                    <option key={g} value={g}>
                      {groups[g][0]} ({count})
                    </option>
                  ) : null;
                })}
              </select>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span aria-live="polite" className="font-semibold">
              {grade?.name ?? "All classes"} · {assigned.length} {grade ? "registered" : "subjects"}
              {visible.length !== assigned.length && " · " + visible.length + " shown"}
            </span>
            {grade && (
              <label className="flex items-center gap-2">
                <Checkbox checked={showAll} onCheckedChange={(v) => setShowAll(v === true)} />
                Include unregistered subjects
              </label>
            )}
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            {grade?.level === "O-Level"
              ? "The general stream has six core subjects. The vocational stream requires Mathematics, English Language, Business Studies and Historia ya Tanzania na Maadili. Other choices depend on the programme. "
              : grade?.level === "A-Level"
                ? "Choose the subjects offered in your school’s combinations. "
                : ""}
            Switches control what teachers can select. Upload lessons in Content to enable document
            generation.
          </p>
        </div>
        <div className="max-h-[68vh] overflow-auto border-t">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-20 bg-muted text-left">
              <tr>
                <th className="sticky left-0 bg-muted p-3">Subject</th>
                {columns.map((c) => (
                  <th key={c.id} className="p-3 whitespace-nowrap">
                    {c.name}
                  </th>
                ))}
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {!visible.length && (
                <tr>
                  <td
                    colSpan={columns.length + 2}
                    className="p-6 text-center text-muted-foreground"
                  >
                    {catalog ? "No matching subjects" : "Loading subjects…"}
                  </td>
                </tr>
              )}
              {catalog &&
                visible.map(({ s, group, row }) => (
                  <tr key={s.id} className="border-t">
                    <td className="sticky left-0 z-10 min-w-36 max-w-72 bg-card p-3 align-top sm:min-w-56">
                      {editing?.id === s.id ? (
                        <div className="flex flex-col gap-1">
                          <Input
                            value={editing.name}
                            onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                            className="h-8"
                          />
                          <Input
                            value={editing.code}
                            onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                            className="h-8 w-20"
                          />
                          <select
                            aria-label="Edit subject level"
                            value={level}
                            onChange={(e) => setLevel(e.target.value as Level)}
                            className="h-8 border bg-background rounded-md"
                          >
                            {["Primary", "O-Level", "A-Level"].map((lv) => (
                              <option key={lv}>{lv}</option>
                            ))}
                          </select>
                          <div className="grid gap-2">
                            {catalog.classes
                              .filter((c) => c.level === level)
                              .map((c) => (
                                <label key={c.id} className="flex gap-2 items-center">
                                  <Checkbox
                                    aria-label={`Register ${c.name}`}
                                    checked={editing.registered_class_ids.includes(c.id)}
                                    onCheckedChange={(v) =>
                                      setEditing({
                                        ...editing,
                                        registered_class_ids: v
                                          ? [...editing.registered_class_ids, c.id]
                                          : editing.registered_class_ids.filter(
                                              (id) => id !== c.id,
                                            ),
                                      })
                                    }
                                  />
                                  {c.name}
                                </label>
                              ))}
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="font-medium">{s.name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {[s.code, grade && groups[group][0], row?.field]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                          {grade?.level === "Primary" && row?.alias && (
                            <p className="text-xs text-muted-foreground">{row.alias}</p>
                          )}
                        </>
                      )}
                    </td>
                    {columns.map((c) => {
                      const key = `${s.id}:${c.id}`;
                      const n = coverage.data?.get(key) ?? 0;
                      const applies = s.registered_class_ids.includes(c.id);
                      return (
                        <td key={c.id} className="p-3 align-top whitespace-nowrap">
                          <label className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                            <Switch
                              aria-label={`${s.name} ${c.name} availability`}
                              checked={applies}
                              disabled={toggleClass.isPending}
                              onCheckedChange={(on) =>
                                toggleClass.mutate({
                                  id: s.id,
                                  classes: on
                                    ? [...s.registered_class_ids, c.id]
                                    : s.registered_class_ids.filter((id) => id !== c.id),
                                })
                              }
                            />
                            {applies ? "On" : "Off"}
                          </label>
                          {busy.has(key) ? (
                            <span className="text-muted-foreground">Generating…</span>
                          ) : localPreview ? (
                            <span className="text-xs">{n} topics</span>
                          ) : n > 0 ? (
                            <Button
                              type="button"
                              variant="link"
                              className="h-auto p-0 text-primary"
                              onClick={() => {
                                if (confirm("Replace this content with a new draft?"))
                                  void generateOne(s.id, c.id, true);
                              }}
                            >
                              {n} topics
                            </Button>
                          ) : applies ? (
                            <Button
                              type="button"
                              variant="link"
                              className="h-auto p-0 text-muted-foreground"
                              onClick={() => void generateOne(s.id, c.id, false)}
                            >
                              Generate
                            </Button>
                          ) : (
                            <span className="text-muted-foreground/50">—</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="p-2 text-right align-top sm:whitespace-nowrap">
                      {editing?.id === s.id ? (
                        <>
                          <Button
                            size="sm"
                            disabled={!editing.registered_class_ids.length}
                            onClick={() => save.mutate(editing)}
                          >
                            Save
                          </Button>{" "}
                          <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditing({
                                id: s.id,
                                name: s.name,
                                code: s.code ?? "",
                                registered_class_ids: s.registered_class_ids,
                              });
                              setLevel(
                                (catalog.classes.find((c) => s.registered_class_ids.includes(c.id))
                                  ?.level ?? "O-Level") as Level,
                              );
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (
                                confirm(
                                  `Delete ${s.name} and all its content and period settings? This cannot be undone. Subjects with existing purchases are protected.`,
                                )
                              )
                                remove.mutate(s.id);
                            }}
                            aria-label={`Delete subject ${s.name}`}
                          >
                            Delete
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
