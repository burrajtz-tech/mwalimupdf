import { WizardProgress } from "@/components/WizardProgress";
import { SubjectPicker, TeacherPicker } from "@/components/BulkSelections";
import { matchesLevel, subjectPair, type Pair } from "@/lib/bulk-selection";
import type { Level } from "@/lib/subject-levels";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueries } from "@tanstack/react-query";
import { useState } from "react";
import { School, UserRound, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import {
  categoriesQuery,
  catalogQuery,
  settingsQuery,
  formatTZS,
  publishedSubjectsQuery,
} from "@/lib/queries";
import { bulkQuote } from "@/lib/bulk";
import { createBulk } from "@/lib/bulk.functions";
import { MOBILE_NETWORKS, detectNetwork, type MobileNetwork } from "@/lib/payment-methods";

export const Route = createFileRoute("/bulk")({
  component: Bulk,
  head: () => ({ meta: [{ title: "Bulk Generate Document — MwalimuPDF" }] }),
});
function Bulk() {
  const { lang } = useI18n(),
    sw = lang === "sw",
    L = (en: string, s: string) => (sw ? s : en);
  const categories = useQuery(categoriesQuery),
    settings = useQuery(settingsQuery),
    catalog = useQuery(catalogQuery);
  const create = useServerFn(createBulk),
    navigate = useNavigate();
  const [school, setSchool] = useState(false),
    [teacher, setTeacher] = useState(""),
    [name, setName] = useState(""),
    [year, setYear] = useState(""),
    [phone, setPhone] = useState(""),
    [override, setOverride] = useState<MobileNetwork | "">("");
  const [level, setLevel] = useState<Level | null>(null),
    [medium, setMedium] = useState("sw");
  const [picked, setPicked] = useState<string[]>([]),
    [draft, setDraft] = useState("");
  const [step, setStep] = useState(1);
  const [choices, setChoices] = useState<Record<string, boolean>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const grades = catalog.data?.classes.filter((c) => matchesLevel(c, level ?? "", medium)) ?? [];
  const ready = useQueries({ queries: grades.map((c) => publishedSubjectsQuery(c.id)) });
  const loading = ready.some((q) => q.isPending),
    failed = ready.some((q) => q.isError);
  const pairs = grades.flatMap((grade, i) =>
    (catalog.data?.subjects ?? []).flatMap((s) => {
      if (!s.registered_class_ids.includes(grade.id) || !ready[i]?.data?.includes(s.id)) return [];
      const pair = subjectPair(grade, s);
      return pair ? [pair] : [];
    }),
  );
  const selected = pairs.filter((p) => choices[String(school) + p.key] ?? (school && p.preset));
  function apply(items: Pair[], value: boolean | "preset") {
    setChoices((prev) => ({
      ...prev,
      ...Object.fromEntries(
        items.map((p) => [String(school) + p.key, value === "preset" ? p.preset : value]),
      ),
    }));
  }
  function go(next: number) {
    setError("");
    setPicked([]);
    setDraft("");
    setStep(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const [excluded, setExcluded] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  if (categories.isError || settings.isError || catalog.isError)
    return (
      <div className="p-10 text-center">
        <Button onClick={() => location.reload()}>Retry</Button>
      </div>
    );
  if (!categories.data || !settings.data || !catalog.data)
    return (
      <p className="p-10 text-center" role="status">
        Loading…
      </p>
    );
  const minimum = settings.data.bulk_minimum,
    discount = settings.data.bulk_discount,
    network = override || detectNetwork(phone);
  const chosen = categories.data.filter((c) => !excluded.includes(c.id));
  const assignments = selected.map((p) => ({
    class_id: p.grade.id,
    subject_id: p.subject.id,
    teacher_name: school ? (names[p.key] ?? "") : teacher.trim(),
  }));
  const quote = bulkQuote(assignments, chosen, discount, minimum);
  const missing = assignments.filter((r) => !r.teacher_name).length;
  const complete =
    !!level &&
    !failed &&
    !loading &&
    assignments.length > 0 &&
    assignments.every((r) => !r.teacher_name || r.teacher_name.length >= 2);
  const canReview = complete && !(school && (picked.length > 0 || !!draft.trim()));
  const selectedYear = year || String(settings.data.default_year);
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <h1 className="page-title">{L("Bulk Generate Document", "Tengeneza nyaraka kwa pamoja")}</h1>
      <p className="mt-3 text-muted-foreground">
        {L(
          "Choose subjects, assign teachers and pay once for all documents.",
          "Chagua masomo, panga walimu na lipia nyaraka zote kwa pamoja.",
        )}
      </p>
      {discount > 0 && (
        <p className="mt-3 font-semibold text-primary">
          {L(
            discount + "% off the total price of " + minimum + " or more documents",
            "Punguzo la " + discount + "% kwa jumla ya nyaraka " + minimum + " au zaidi",
          )}
        </p>
      )}
      <WizardProgress
        labels={[
          L("Subjects", "Masomo"),
          L("Teachers", "Walimu"),
          L("Order details", "Maelezo ya agizo"),
        ]}
        step={step}
        canVisit={(target) =>
          !busy &&
          (target <= step ||
            (target === step + 1 &&
              (step === 1 ? !!selected.length && !loading && !failed : canReview)))
        }
        onVisit={go}
      />
      <form
        className="mt-7 grid gap-6 text-sm font-medium"
        onSubmit={async (e) => {
          e.preventDefault();
          if (step !== 3 || !level) return;
          if (!network || busy || quote.count < 2 || quote.duplicate || !complete) return;
          if (
            missing &&
            !window.confirm(
              L(
                "Teacher names will be blank for " +
                  missing +
                  " class and subject assignments. Continue without these names?",
                "Sehemu ya jina la mwalimu itabaki wazi kwa masomo " +
                  missing +
                  ". Endelea bila majina haya?",
              ),
            )
          )
            return;
          setBusy(true);
          setError("");
          try {
            const res = await create({
              data: {
                level,
                allow_blank_names: missing > 0,
                mode: school ? "school" : "teacher",
                school_name: name,
                phone_number: phone.replace(/\s/g, ""),
                network,
                year: Number(selectedYear),
                categories: chosen.map((c) => c.id),
                assignments,
                expected: quote.total,
              },
            });
            await navigate({
              to: "/document/$reference",
              params: { reference: res.reference },
              search: { token: res.token },
            });
          } catch (err) {
            setError(err instanceof Error ? err.message : "Please try again.");
            setBusy(false);
          }
        }}
      >
        <div className="flex flex-wrap gap-2">
          {[false, true].map((mode) => (
            <Button
              key={String(mode)}
              type="button"
              variant={school === mode ? "default" : "outline"}
              aria-pressed={mode === school}
              disabled={busy}
              onClick={() => {
                if (mode !== school) {
                  setSchool(mode);
                  go(1);
                }
              }}
            >
              {mode ? <School /> : <UserRound />}
              {mode ? L("Whole school", "Shule nzima") : L("One teacher", "Mwalimu mmoja")}
            </Button>
          ))}
        </div>

        {step === 1 ? (
          <>
            <fieldset className="grid min-w-0 gap-3">
              <legend className="mb-2 text-base">{L("School level", "Ngazi ya elimu")}</legend>
              <div className="grid grid-cols-3 gap-2">
                {(["Primary", "O-Level", "A-Level"] as const).map((l) => (
                  <Button
                    type="button"
                    key={l}
                    className="px-1 text-sm"
                    variant={level === l ? "default" : "outline"}
                    aria-pressed={l === level}
                    onClick={() => setLevel(l)}
                  >
                    {l === "Primary" ? L("Primary", "Msingi") : l}
                  </Button>
                ))}
              </div>
              {level === "Primary" && (
                <div className="flex flex-wrap items-center gap-2">
                  {L("Medium", "Lugha ya kufundishia")}
                  {["sw", "en"].map((m) => (
                    <Button
                      key={m}
                      type="button"
                      variant={m === medium ? "default" : "outline"}
                      aria-pressed={medium === m}
                      onClick={() => setMedium(m)}
                    >
                      {m === "sw" ? "Kiswahili" : "English"}
                    </Button>
                  ))}
                </div>
              )}
            </fieldset>
            {level &&
              (failed ? (
                <Button
                  type="button"
                  onClick={() =>
                    ready.forEach((q) => {
                      if (q.isError) void q.refetch();
                    })
                  }
                >
                  Retry
                </Button>
              ) : loading ? (
                <p role="status">{L("Checking subjects…", "Inakagua masomo…")}</p>
              ) : (
                <>
                  <SubjectPicker
                    key={level + medium + school}
                    grades={grades}
                    pairs={pairs}
                    selected={selected}
                    apply={apply}
                    school={school}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span aria-live="polite">
                      {selected.length} {L("class and subject pairs", "masomo kwa madarasa")}
                    </span>
                    <Button type="button" disabled={!selected.length} onClick={() => go(2)}>
                      {L("Next · Teachers", "Endelea · Walimu")}
                    </Button>
                  </div>
                </>
              ))}
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {level} {level === "Primary" ? (medium === "en" ? "English" : "Kiswahili") : ""} ·{" "}
                {selected.length} {L("assignments", "masomo")}
              </span>
              <Button variant="outline" type="button" disabled={busy} onClick={() => go(1)}>
                {L("Edit subjects", "Badili masomo")}
              </Button>
            </div>
            {step === 2 ? (
              <>
                {school ? (
                  <TeacherPicker
                    picked={picked}
                    setPicked={setPicked}
                    name={draft}
                    setName={setDraft}
                    pairs={selected}
                    names={names}
                    assign={(keys, n) =>
                      setNames((prev) => ({
                        ...prev,
                        ...Object.fromEntries(keys.map((k) => [k, n])),
                      }))
                    }
                  />
                ) : (
                  <label className="grid gap-2">
                    {L("Teacher name", "Jina la mwalimu")}
                    <Input
                      minLength={2}
                      maxLength={120}
                      value={teacher}
                      onChange={(e) => setTeacher(e.target.value)}
                    />
                  </label>
                )}
                {school && (picked.length > 0 || draft.trim()) ? (
                  <p role="status">
                    {L(
                      "Assign the teacher or clear your selection and name to continue.",
                      "Panga mwalimu au futa chaguo na jina kuendelea.",
                    )}
                  </p>
                ) : (
                  missing > 0 && (
                    <p
                      role="alert"
                      className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950"
                    >
                      {L(
                        "Missing teacher names for " +
                          missing +
                          " assignments. The name fields on those documents will be blank.",
                        "Masomo " +
                          missing +
                          " hayana majina ya walimu. Nafasi za majina kwenye nyaraka hizo zitabaki wazi.",
                      )}
                    </p>
                  )
                )}
                <div className="flex flex-wrap justify-end gap-2">
                  <Button type="button" disabled={!canReview} onClick={() => go(3)}>
                    {missing === assignments.length
                      ? L("Continue without teacher names", "Endelea bila majina")
                      : missing
                        ? L("Continue with blank names", "Endelea bila baadhi ya majina")
                        : L("Next · Order details", "Endelea · Maelezo")}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl">{L("3. Order details", "3. Maelezo ya agizo")}</h2>
                  <Button type="button" variant="outline" disabled={busy} onClick={() => go(2)}>
                    {L("Edit teachers", "Badili walimu")}
                  </Button>
                </div>
                <details className="rounded-2xl border p-4">
                  <summary className="cursor-pointer">
                    {L("Review assignments", "Hakiki masomo")} · {missing}{" "}
                    {L("without names", "bila majina")}
                  </summary>
                  <ul className="mt-2 max-h-64 divide-y overflow-auto">
                    {selected.map((p, i) => (
                      <li key={p.key} className="break-words py-2">
                        {p.grade.name} · {p.subject.name} ·{" "}
                        {assignments[i]?.teacher_name || L("Blank", "Wazi")}
                      </li>
                    ))}
                  </ul>
                </details>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-2">
                    {L("School name", "Jina la shule")}
                    <Input
                      required
                      minLength={2}
                      maxLength={160}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                  <label className="grid gap-2">
                    {L("Academic year", "Mwaka wa masomo")}
                    <Input
                      type="number"
                      min={2020}
                      max={2100}
                      required
                      value={selectedYear}
                      onChange={(e) => setYear(e.target.value)}
                    />
                  </label>
                </div>
                <section>
                  <h2 className="mb-3 text-xl">
                    {L("Documents per assignment", "Nyaraka kwa kila somo")}
                  </h2>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {categories.data.map((c) => {
                      const off = excluded.includes(c.id);
                      return (
                        <Button
                          key={c.id}
                          type="button"
                          className="h-auto min-h-12 flex-wrap px-3 text-sm"
                          aria-pressed={!off}
                          variant={off ? "outline" : "default"}
                          onClick={() =>
                            setExcluded(
                              off ? excluded.filter((id) => id !== c.id) : [...excluded, c.id],
                            )
                          }
                        >
                          {!off && <Check />}
                          {sw ? c.name_sw : c.name_en} · {formatTZS(c.base_price_tzs)}
                        </Button>
                      );
                    })}
                  </div>
                </section>
                <section className="grid gap-4 sm:grid-cols-2">
                  <h2 className="text-xl sm:col-span-2">
                    {L("Contact", "Mawasiliano")} · Lipa Namba
                  </h2>
                  <label className="grid gap-2">
                    {L("Mobile number", "Namba ya simu")}
                    <Input
                      type="tel"
                      required
                      placeholder="0712 345 678"
                      value={phone}
                      onChange={(e) => {
                        if (detectNetwork(e.target.value) !== detectNetwork(phone)) setOverride("");
                        setPhone(e.target.value);
                      }}
                    />
                  </label>
                  <label className="grid gap-2">
                    {L("Mobile money network", "Mtandao wa malipo")}
                    <select
                      required
                      value={network}
                      onChange={(e) => setOverride(e.target.value as MobileNetwork)}
                    >
                      <option value="">{L("Choose network", "Chagua mtandao")}</option>
                      {MOBILE_NETWORKS.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="text-muted-foreground sm:col-span-2">
                    {L(
                      "Check the suggested network. Use this phone and school name to recover the order. Admin can see your contact, previews and payment status.",
                      "Hakiki mtandao. Tumia simu na shule hii kurejesha nyaraka. Msimamizi ataona taarifa za mawasiliano, hakiki na malipo.",
                    )}
                  </p>
                </section>
                <section className="grid gap-3 rounded-3xl bg-secondary p-5" aria-live="polite">
                  <p className="flex justify-between">
                    {quote.count} {L("documents", "nyaraka")}
                    <span>{formatTZS(quote.subtotal)}</span>
                  </p>
                  {quote.count >= minimum && discount > 0 && (
                    <p className="flex justify-between text-primary">
                      {discount}% {L("off", "punguzo")}
                      <span>−{formatTZS(quote.savings)}</span>
                    </p>
                  )}
                  <p className="flex justify-between border-t pt-3 text-lg font-semibold">
                    {L("Total", "Jumla")}
                    <span>{formatTZS(quote.total)}</span>
                  </p>
                  {quote.count >= 2 && quote.count < minimum && discount > 0 && (
                    <p>
                      {L(
                        "Full price. The " +
                          discount +
                          "% discount starts at " +
                          minimum +
                          " documents.",
                        "Bei kamili. Punguzo la " +
                          discount +
                          "% linaanza kwa nyaraka " +
                          minimum +
                          ".",
                      )}
                    </p>
                  )}
                  {busy && (
                    <div role="status" className="grid gap-2">
                      <span>
                        {L(
                          "Checking schedules and preparing " + quote.count + " documents…",
                          "Inakagua ratiba na kuandaa nyaraka " + quote.count + "…",
                        )}
                      </span>
                      <progress
                        className="h-3 w-full accent-primary"
                        aria-label={L("Bulk generation progress", "Maendeleo ya utengenezaji")}
                      />
                    </div>
                  )}
                  {quote.count < 2 && (
                    <p>{L("Select at least two documents.", "Chagua angalau nyaraka mbili.")}</p>
                  )}
                  {complete && quote.duplicate && (
                    <p>{L("Remove duplicate assignments.", "Ondoa masomo yanayojirudia.")}</p>
                  )}
                  {phone && !/^(\+?255|0)[67]\d{8}$/.test(phone.replace(/\s/g, "")) && (
                    <p>
                      {L("Enter a Tanzanian mobile number.", "Weka namba ya simu ya Tanzania.")}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {L(
                      "Standard timetable and syllabus order. Periods may be shortened to fit the calendar.",
                      "Ratiba ya kawaida na mpangilio wa muhtasari. Vipindi vinaweza kupunguzwa kulingana na kalenda.",
                    )}
                  </p>
                  {error && <p role="alert">{error}</p>}
                  <Button
                    disabled={
                      busy ||
                      !complete ||
                      quote.duplicate ||
                      quote.count < 2 ||
                      !network ||
                      !/^(\+?255|0)[67]\d{8}$/.test(phone.replace(/\s/g, ""))
                    }
                  >
                    {busy
                      ? L("Checking schedules…", "Inakagua ratiba…")
                      : L("Preview bulk order", "Hakiki nyaraka")}
                  </Button>
                </section>
              </>
            )}
          </>
        )}
      </form>
    </main>
  );
}
