import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import type { Grade, Pair } from "@/lib/bulk-selection";

function useText() {
  const { lang } = useI18n();
  return (en: string, sw: string) => (lang === "sw" ? sw : en);
}
export function SubjectPicker({
  grades,
  pairs,
  selected,
  apply,
  school,
}: {
  grades: Grade[];
  pairs: Pair[];
  selected: Pair[];
  apply: (items: Pair[], value: boolean | "preset") => void;
  school: boolean;
}) {
  const L = useText();
  const [active, setActive] = useState(""),
    [search, setSearch] = useState("");
  const grade = grades.find((c) => c.id === active) ?? grades[0];
  const current = pairs.filter((p) => p.grade.id === grade?.id);
  const ids = new Set(selected.map((p) => p.key));
  const visible = current.filter((p) =>
    p.subject.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <section className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl">{L("1. Subjects by class", "1. Masomo kwa darasa")}</h2>
        <div className="flex flex-wrap gap-2">
          {school && (
            <Button
              size="sm"
              type="button"
              variant="outline"
              onClick={() => apply(pairs, "preset")}
            >
              {L("Restore defaults", "Rejesha chaguo")}
            </Button>
          )}
          <Button type="button" size="sm" variant="outline" onClick={() => apply(pairs, false)}>
            {L("Clear all classes", "Futa madarasa yote")}
          </Button>
        </div>
      </div>
      <p className="text-muted-foreground">
        {school
          ? L(
              "Core and general subjects are selected where available. Choose a class to change its subjects. Only subjects with teaching content appear.",
              "Masomo ya msingi na ya jumla yamechaguliwa yanapopatikana. Chagua darasa kurekebisha masomo yenye maudhui.",
            )
          : L(
              "Choose a class and tick your subjects. Repeat for other classes.",
              "Chagua darasa na masomo yako. Rudia kwa madarasa mengine.",
            )}
      </p>
      <div className="flex flex-wrap gap-2">
        {grades.map((c) => (
          <Button
            type="button"
            key={c.id}
            aria-pressed={c.id === grade?.id}
            variant={c.id === grade?.id ? "default" : "outline"}
            className="h-11 px-3 text-sm"
            onClick={() => {
              setActive(c.id);
              setSearch("");
            }}
          >
            {c.name} · {selected.filter((p) => p.grade.id === c.id).length}
          </Button>
        ))}
      </div>
      <div className="grid min-w-0 gap-3 rounded-3xl border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg">{grade?.name}</h3>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => apply(current, true)}>
              {L("Select all", "Chagua yote")}
            </Button>
            {school && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => apply(current, "preset")}
              >
                {L("Defaults", "Rejesha")}
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => apply(current, false)}>
              {L("Clear class", "Futa chaguo")}
            </Button>
          </div>
        </div>
        {current.length > 10 && (
          <Input
            type="search"
            aria-label={L("Find subject", "Tafuta somo")}
            placeholder={L("Find a subject…", "Tafuta somo…")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        )}
        {!visible.length && (
          <p>{L("No matching subjects with content.", "Hakuna masomo yenye maudhui.")}</p>
        )}
        <div className="max-h-80 overflow-y-auto grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {visible
            .sort((a, b) => Number(b.core) - Number(a.core) || Number(b.preset) - Number(a.preset))
            .map((p) => (
              <label
                key={p.key}
                className={
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl p-3 " +
                  (ids.has(p.key) ? "bg-secondary text-primary" : "bg-muted/50")
                }
              >
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-primary"
                  checked={ids.has(p.key)}
                  onChange={(e) => apply([p], e.target.checked)}
                />
                {p.subject.name}
              </label>
            ))}
        </div>
      </div>
    </section>
  );
}

export function TeacherPicker({
  pairs,
  names,
  assign,
  picked,
  setPicked,
  name,
  setName,
}: {
  pairs: Pair[];
  names: Record<string, string>;
  picked: string[];
  setPicked: (p: string[]) => void;
  name: string;
  setName: (n: string) => void;
  assign: (keys: string[], name: string) => void;
}) {
  const L = useText();
  const [search, setSearch] = useState("");
  const teacher = name.trim();
  const known = [...new Set(pairs.map((p) => names[p.key]).filter((n): n is string => !!n))];
  const groups = [...new Map(pairs.map((p) => [p.subject.id, p.subject])).values()];
  const count = pairs.filter((p) => names[p.key]).length;
  function toggle(rows: Pair[]) {
    const keys = rows.map((p) => p.key);
    setPicked(
      keys.every((k) => picked.includes(k))
        ? picked.filter((k) => !keys.includes(k))
        : [...new Set([...picked, ...keys])],
    );
  }
  function commit(value: string) {
    if (
      value &&
      pairs.some((p) => picked.includes(p.key) && names[p.key] && names[p.key] !== value) &&
      !window.confirm(
        L(
          "Replace the existing teacher on the selected classes?",
          "Badilisha mwalimu wa madarasa uliyochagua?",
        ),
      )
    )
      return;
    assign(picked, value);
    setPicked([]);
    setSearch("");
    setName("");
  }
  return (
    <section className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl">{L("2. Assign teachers", "2. Panga walimu")}</h2>
        <span aria-live="polite">
          {count} / {pairs.length} {L("assigned", "yamepangiwa")}
        </span>
      </div>
      <p className="text-muted-foreground">
        {L(
          "Enter a name once. Pick a subject for all its classes or choose individual classes. Save and repeat for the next teacher.",
          "Andika jina mara moja. Chagua somo kwa madarasa yote au chagua darasa moja moja. Hifadhi kisha endelea na mwalimu mwingine.",
        )}
      </p>
      {known.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {known.map((n) => (
            <Button
              key={n}
              type="button"
              variant="outline"
              size="sm"
              className="max-w-full"
              onClick={() => setName(n)}
            >
              <span className="truncate">{n}</span>
            </Button>
          ))}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          aria-label={L("Teacher name", "Jina la mwalimu")}
          placeholder={L("Teacher name", "Jina la mwalimu")}
          value={name}
          maxLength={120}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          type="search"
          aria-label={L("Search assignments", "Tafuta somo au darasa")}
          placeholder={L("Search subject or class", "Tafuta somo au darasa")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span>{L("Pick a full class", "Chagua darasa zima")}</span>
        {[...new Map(pairs.map((p) => [p.grade.id, p.grade])).values()].map((g) => (
          <Button
            size="sm"
            key={g.id}
            type="button"
            variant="outline"
            onClick={() => toggle(pairs.filter((p) => p.grade.id === g.id))}
          >
            {g.name}
          </Button>
        ))}
      </div>
      <div className="grid max-h-96 min-w-0 divide-y overflow-y-auto rounded-2xl border px-3">
        {groups.map((s) => {
          const rows = pairs.filter(
            (p) =>
              p.subject.id === s.id &&
              (s.name + " " + p.grade.name).toLowerCase().includes(search.trim().toLowerCase()),
          );
          if (!rows.length) return null;
          return (
            <div key={s.id} className="grid min-w-0 gap-2 py-3 md:grid-cols-[12rem_1fr]">
              <label className="flex min-h-11 cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-primary"
                  checked={rows.every((r) => picked.includes(r.key))}
                  onChange={() => toggle(rows)}
                />
                {s.name}
              </label>
              <div className="flex min-w-0 flex-wrap gap-2">
                {rows.map((p) => (
                  <Button
                    key={p.key}
                    className="h-auto min-h-11 max-w-full flex-col gap-0 px-3 text-sm"
                    type="button"
                    variant={
                      picked.includes(p.key) ? "default" : names[p.key] ? "secondary" : "outline"
                    }
                    aria-pressed={picked.includes(p.key)}
                    aria-label={s.name + " · " + p.grade.name}
                    onClick={() => toggle([p])}
                  >
                    {p.grade.name}
                    {names[p.key] && (
                      <span className="max-w-full truncate text-xs">{names[p.key]}</span>
                    )}
                  </Button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={teacher.length < 2 || !picked.length}
          onClick={() => commit(teacher)}
        >
          {L("Assign teacher", "Panga mwalimu")} ({picked.length})
        </Button>
        {!!picked.length && (
          <>
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                setPicked([]);
                setName("");
              }}
            >
              {L("Clear selection", "Futa chaguo")}
            </Button>
            {picked.some((k) => names[k]) && (
              <Button type="button" variant="outline" onClick={() => commit("")}>
                {L("Remove names", "Ondoa majina")}
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
