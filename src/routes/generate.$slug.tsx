import { WizardProgress } from "@/components/WizardProgress";
import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { arrangeGroups, groupTopics, isALevel, yearLabel } from "@/lib/academic-year";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { selectionSummary, subjectOptions } from "@/lib/curriculum";
import {
  publishedSubjectsQuery,
  calendarQuery,
  settingsQuery,
  catalogQuery,
  categoriesQuery,
  contentQuery,
  formatTZS,
  periodConfigQuery,
} from "@/lib/queries";
import { detectNetwork, MOBILE_NETWORKS, type MobileNetwork } from "@/lib/payment-methods";
import { createOrder } from "@/lib/orders.functions";
import { useI18n } from "@/lib/i18n";
import { type Level } from "@/lib/subject-levels";
import { SubjectCombobox } from "@/components/SubjectCombobox";
import { LessonOptions } from "@/components/LessonOptions";
import { estimateProgramme } from "@/lib/programme";
import { isFormOne, endsInOctober } from "@/lib/programme-rules";
import { validateTimetable, type TeachingSlot } from "@/lib/schedule";

export const Route = createFileRoute("/generate/$slug")({
  loader: async ({ context, params }) => {
    const [cats] = await Promise.all([
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(catalogQuery),
    ]);
    const cat = cats.find((c) => c.slug === params.slug);
    if (!cat) throw notFound();
    return { name: cat.name_en };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? "Document"} generator — MwalimuPDF` },
      {
        name: "description",
        content: `Generate a full-year ${loaderData?.name ?? "document"} for your subject and class.`,
      },
      { property: "og:title", content: `${loaderData?.name ?? "Document"} — MwalimuPDF` },
      { property: "og:description", content: "Your academic documents, generated automatically." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  notFoundComponent: () => <p className="p-10 text-center">This document type does not exist.</p>,
  errorComponent: GeneratorError,
  component: Wizard,
});

function GeneratorError() {
  const { lang } = useI18n();
  return (
    <div className="mx-auto max-w-md p-8 text-center" role="alert">
      <p className="mb-4">
        {lang === "sw"
          ? "Imeshindikana kufungua fomu ya nyaraka. Tafadhali jaribu tena."
          : "The document form couldn’t load. Please try again."}
      </p>
      <Button onClick={() => window.location.reload()}>
        {lang === "sw" ? "Jaribu tena" : "Try again"}
      </Button>
    </div>
  );
}

function Wizard() {
  const { slug } = Route.useParams();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const { data: cats } = useSuspenseQuery(categoriesQuery);
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const cat = cats.find((c) => c.slug === slug);
  const create = useServerFn(createOrder);
  const [step, setStep] = useState(1);
  const settings = useQuery(settingsQuery);
  const [f, setF] = useState({
    subject_id: "",
    class_id: "",
    year: 2026,
    teacher_name: "",
    school_name: "",
    phone_number: "",
  });
  const [paymentProvider, setPaymentProvider] = useState<MobileNetwork | "">("");
  useEffect(() => {
    if (settings.data) setF((x) => ({ ...x, year: settings.data.default_year }));
  }, [settings.data]);
  const [level, setLevel] = useState<Level>("O-Level");
  const validYear = Number.isInteger(f.year) && f.year >= 2020 && f.year <= 2100;
  const calendar = useQuery({ ...calendarQuery(f.year, level), enabled: validYear });
  const hasTerm = calendar.data?.some(
    (term) => term.period_type === "teaching" && term.year === f.year,
  );
  const [books, setBooks] = useState([""]);
  const references = books.map((b) => b.trim()).filter(Boolean);
  const [orientation, setOrientation] = useState(0);
  const className = catalog.classes.find((c) => c.id === f.class_id)?.name ?? "";
  const [slots, setSlots] = useState<TeachingSlot[]>([]);
  const [reg, setReg] = useState({ girls: "", boys: "" });
  const [logDates, setLogDates] = useState<"auto" | "blank">("auto");
  const selectedSubject = catalog.subjects.find((s) => s.id === f.subject_id);
  const [medium, setMedium] = useState<"sw" | "en">("sw");
  const hasEnglish = catalog.classes.some(
    (c) => c.level === "Primary" && c.name.startsWith("Standard "),
  );
  const splitPrimary = level === "Primary" && hasEnglish;
  const visibleClasses = catalog.classes.filter(
    (c) => !splitPrimary || c.name.startsWith("Standard ") === (medium === "en"),
  );
  const levelClasses = visibleClasses.filter(
    (c) =>
      c.level === level &&
      (selectedSubject
        ? selectedSubject.registered_class_ids.includes(c.id)
        : catalog.subjects.some((s) => s.registered_class_ids.includes(c.id))),
  );
  const levelSubjects = subjectOptions(
    { ...catalog, classes: visibleClasses },
    level,
    f.class_id,
  ).filter((s) => !splitPrimary || medium === "en" || s.group !== "en");
  const published = useQuery(publishedSubjectsQuery(f.class_id));
  const ready = levelSubjects.filter((s) => published.data?.includes(s.id));
  const classLabel = lang === "sw" && level === "Primary" ? "Darasa" : t("klass");
  const chooseSubject = (id: string) => {
    setBooks([""]);
    setF({ ...f, subject_id: id });
    setSlots([]);
  };
  const pc = useQuery(periodConfigQuery(f.subject_id, f.class_id));
  const timetableErrors = validateTimetable(
    slots,
    pc.data?.periods_per_week ?? 4,
    pc.data?.period_minutes ?? 40,
  );
  const [custom, setCustom] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const content = useQuery(contentQuery(f.subject_id, f.class_id));
  const groups = groupTopics(content.data?.topics ?? []);
  useEffect(() => {
    setPicked([]);
  }, [content.data]);
  const togglePick = (g: number) =>
    setPicked((p) => (p.includes(g) ? p.filter((x) => x !== g) : [...p, g]));
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: k === "year" ? Number(e.target.value) : e.target.value });

  const plan = useMemo(() => {
    if (
      !content.data?.topics.length ||
      !calendar.data ||
      !pc.data ||
      !validYear ||
      timetableErrors.length
    )
      return null;
    return estimateProgramme({
      loads: content.data.loads,
      terms: calendar.data,
      klass: className,
      subject: selectedSubject?.name ?? "",
      year: f.year,
      advanced: isALevel(level),
      orientation,
      periodsPerWeek: pc.data.periods_per_week,
      minutes: pc.data.period_minutes,
      slots,
    });
  }, [
    content.data,
    calendar.data,
    pc.data,
    validYear,
    timetableErrors.length,
    className,
    selectedSubject?.name,
    f.year,
    level,
    orientation,
    slots,
  ]);
  if (!cat) return null;
  const step1Ok =
    !!plan &&
    !plan.shortage &&
    validYear &&
    hasTerm &&
    !!selectedSubject?.registered_class_ids.includes(f.class_id) &&
    f.teacher_name.trim().length > 1 &&
    f.school_name.trim().length > 1 &&
    !timetableErrors.length;
  const submit = async () => {
    setBusy(true);
    try {
      const res = await create({
        data: {
          category_id: cat.id,
          subject_id: f.subject_id,
          class_id: f.class_id,
          year: f.year,
          teacher_name: f.teacher_name,
          school_name: f.school_name,
          phone_number: f.phone_number.replace(/\s/g, ""),
          arrangement: custom && picked.length ? arrangeGroups(groups, picked) : [],
          options: {
            payment_provider: paymentProvider || detectNetwork(f.phone_number) || undefined,
            ...(cat.layout !== "logbook" && references.length
              ? { textbook_references: references }
              : {}),
            ...(slots.length ? { teaching_slots: slots } : {}),
            ...(isFormOne(className) && orientation > 0 ? { orientation_weeks: orientation } : {}),
            ...(cat.layout === "lesson_plan"
              ? {
                  ...(Number(reg.girls) > 0
                    ? { registered_girls: Math.floor(Number(reg.girls)) }
                    : {}),
                  ...(Number(reg.boys) > 0
                    ? { registered_boys: Math.floor(Number(reg.boys)) }
                    : {}),
                }
              : {}),
            ...(cat.layout === "logbook" ? { logbook_dates: logDates } : {}),
          },
        },
      });
      try {
        window.localStorage.setItem(`md-${res.reference}`, res.token);
      } catch {
        /* The document URL includes its token. */
      }
      navigate({
        to: "/document/$reference",
        params: { reference: res.reference },
        search: { token: res.token },
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message.slice(0, 200) : "Could not generate");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <p className="text-sm font-semibold text-primary">{formatTZS(cat.base_price_tzs)}</p>
      <h1 className="page-title">{lang === "sw" ? cat.name_sw : cat.name_en}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {lang === "sw"
          ? "Hakiki kurasa mbili bure. Malipo yaliyothibitishwa yanafungua hati kamili."
          : "Preview two pages free. Verified payment unlocks the full document."}
      </p>
      <WizardProgress
        labels={[
          lang === "sw" ? "Taarifa" : "Details",
          t("arrangement"),
          lang === "sw" ? "Mawasiliano" : "Contacts",
        ]}
        step={step}
        canVisit={(target) => target === 1 || (!!step1Ok && !!content.data?.topics.length)}
        onVisit={setStep}
      />
      <div className="mt-7 bg-card">
        {step === 1 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5 sm:col-span-2">
              <Label>{lang === "sw" ? "Ngazi ya elimu" : "School level"}</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["Primary", "O-Level", "A-Level"] as const).map((lv) => (
                  <Button
                    className="max-sm:px-1 max-sm:text-xs"
                    key={lv}
                    type="button"
                    variant={level === lv ? "default" : "outline"}
                    onClick={() => {
                      setLevel(lv);
                      setBooks([""]);
                      setOrientation(0);
                      setF({ ...f, subject_id: "", class_id: "" });
                      setSlots([]);
                    }}
                  >
                    {lv === "Primary" ? (
                      lang === "sw" ? (
                        "Msingi"
                      ) : (
                        "Primary"
                      )
                    ) : lv === "O-Level" ? (
                      <span>
                        <span className="hidden sm:inline">Secondary </span>O-Level
                      </span>
                    ) : (
                      "A-Level"
                    )}
                  </Button>
                ))}
              </div>
            </div>
            {splitPrimary && (
              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-medium mb-2">
                  {lang === "sw" ? "Lugha ya kufundishia" : "Medium of instruction"}
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {(["sw", "en"] as const).map((m) => (
                    <Button
                      key={m}
                      type="button"
                      aria-pressed={medium === m}
                      variant={medium === m ? "default" : "outline"}
                      onClick={() => {
                        if (m === medium) return;
                        setMedium(m);
                        setF({ ...f, class_id: "", subject_id: "" });
                        setBooks([""]);
                        setSlots([]);
                        setOrientation(0);
                      }}
                    >
                      {m === "sw" ? "Kiswahili" : "English"}
                    </Button>
                  ))}
                </div>
              </fieldset>
            )}
            <div className="grid min-w-0 content-start gap-1.5">
              <Label>{classLabel}</Label>
              <Select
                value={f.class_id}
                onValueChange={(v) => {
                  setBooks([""]);
                  setOrientation(0);
                  setF({ ...f, class_id: v });
                  setSlots([]);
                }}
              >
                <SelectTrigger aria-label={classLabel}>
                  <SelectValue placeholder={lang === "sw" ? "Chagua darasa" : "Choose class"} />
                </SelectTrigger>
                <SelectContent>
                  {levelClasses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid min-w-0 content-start gap-1.5">
              <Label>{t("subject")}</Label>
              <SubjectCombobox
                subjects={levelSubjects}
                value={f.subject_id}
                label={t("subject")}
                onChange={chooseSubject}
                ready={published.data}
              />
            </div>
            {(f.class_id || f.subject_id) && (
              <div className="-mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground sm:col-span-2">
                {!!f.class_id && <span>{selectionSummary(levelSubjects, lang === "sw")}</span>}
                {!f.subject_id && ready.length > 0 && ready.length <= 5 && (
                  <>
                    <span>{lang === "sw" ? "Yenye maudhui" : "With content"}</span>
                    {ready.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className="font-medium text-primary underline underline-offset-2"
                        onClick={() => chooseSubject(s.id)}
                      >
                        {s.name}
                      </button>
                    ))}
                  </>
                )}
                <button
                  type="button"
                  className="ml-auto font-medium text-primary underline underline-offset-2"
                  onClick={() => {
                    setBooks([""]);
                    setOrientation(0);
                    setF({ ...f, class_id: "", subject_id: "" });
                    setSlots([]);
                  }}
                >
                  {lang === "sw" ? "Futa chaguo" : "Clear selection"}
                </button>
              </div>
            )}
            {isFormOne(className) && (
              <div className="grid gap-2 rounded-lg border bg-muted/30 p-3 sm:col-span-2">
                <Label htmlFor="orientation-weeks">
                  {lang === "sw"
                    ? "Kidato cha Kwanza · Utambulisho na upimaji wa awali"
                    : "Form One · Orientation & Baseline"}
                </Label>
                <select
                  id="orientation-weeks"
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  value={orientation}
                  onChange={(e) => setOrientation(Number(e.target.value))}
                >
                  <option value={0}>{lang === "sw" ? "Hakuna" : "Off"}</option>
                  {Array.from({ length: 8 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {lang === "sw" ? "Wiki " + n : n + (n === 1 ? " week" : " weeks")}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">
                  {lang === "sw"
                    ? "Chagua hadi wiki 8 za mwanzo. Masomo ya muhtasari yatafuata."
                    : "Reserve up to 8 teaching weeks at the start of the year. Syllabus activities follow."}
                </p>
              </div>
            )}
            {endsInOctober(className) && (
              <p className="rounded-md bg-muted p-3 text-sm sm:col-span-2">
                {lang === "sw"
                  ? "Darasa la mtihani. Shughuli zote zitakamilika kufikia wiki ya pili ya Oktoba (tarehe 14 au kabla)."
                  : "Candidate class. All activities finish by the second week of October (14 October or earlier)."}
              </p>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="tn">{t("teacher")}</Label>
              <Input id="tn" value={f.teacher_name} onChange={set("teacher_name")} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="sn">{t("school")}</Label>
              <Input
                id="sn"
                placeholder={level === "Primary" ? "e.g. Mahiwa SM" : "e.g. Mahiwa SS"}
                value={f.school_name}
                onChange={set("school_name")}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="yr">{t("year")}</Label>
              <Input
                id="yr"
                type="number"
                min={2020}
                max={2100}
                value={f.year}
                onChange={set("year")}
              />
              {isALevel(level) && (
                <p className="text-xs text-muted-foreground">
                  A-Level year: {yearLabel(f.year, level)} (July – June)
                </p>
              )}
            </div>
            {(!validYear || (calendar.isSuccess && !hasTerm)) && (
              <p className="text-sm text-destructive sm:col-span-2">
                {lang === "sw"
                  ? "Hakuna kalenda ya masomo ya mwaka huu."
                  : "There is no school calendar for this year."}
              </p>
            )}
            <LessonOptions
              attendance={cat.layout === "lesson_plan"}
              sw={lang === "sw"}
              slots={slots}
              onChange={setSlots}
              registered={reg}
              onRegistered={setReg}
              periodsPerWeek={pc.data?.periods_per_week ?? 4}
              periodMinutes={pc.data?.period_minutes ?? 40}
            />
            {cat.layout !== "logbook" && (
              <details className="sm:col-span-2 border-t pt-3" key={f.class_id + f.subject_id}>
                <summary className="cursor-pointer py-3 font-medium">
                  {lang === "sw" ? "Rejea za vitabu (si lazima)" : "Textbook reference (optional)"}
                  {references.length > 0 ? " · " + references.length : ""}
                </summary>
                <div className="grid gap-3 pb-3">
                  <p className="text-sm text-muted-foreground">
                    {lang === "sw"
                      ? "Acha wazi kutumia kitabu cha mwanafunzi cha TET."
                      : "Leave blank to use the TIE student’s book for this class."}
                  </p>
                  {books.map((b, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <Input
                        aria-label={(lang === "sw" ? "Kitabu " : "Book ") + (i + 1)}
                        id={"textbook-" + i}
                        value={b}
                        maxLength={250}
                        onChange={(e) =>
                          setBooks(books.map((v, j) => (i === j ? e.target.value : v)))
                        }
                        placeholder={
                          lang === "sw"
                            ? "Mwandishi. (Mwaka). Jina la kitabu."
                            : "Author. (Year). Book title. Publisher."
                        }
                      />
                      {books.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setBooks(books.filter((_, j) => i !== j))}
                        >
                          {lang === "sw" ? "Ondoa" : "Remove"}
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    className="justify-self-start"
                    onClick={() => setBooks([...books, ""])}
                  >
                    {lang === "sw" ? "+ Ongeza kitabu" : "+ Add another book"}
                  </Button>
                </div>
              </details>
            )}
            {plan?.shortage ? (
              <p role="alert" className="text-sm text-destructive sm:col-span-2">
                {lang === "sw"
                  ? "Vipindi havitoshi kwa shughuli zote. Hakiki ratiba."
                  : "There are fewer teaching periods than activities. Check your timetable."}
              </p>
            ) : (
              plan && (
                <div className="rounded-md border p-3 text-sm sm:col-span-2" aria-live="polite">
                  <strong>
                    {lang === "sw" ? "Mwisho wa mpango" : "Programme ends"} {plan.finish}
                  </strong>
                  {plan.reserved > 0 && (
                    <p>
                      {plan.reserved}{" "}
                      {lang === "sw"
                        ? "vipindi vya utambulisho na upimaji wa awali"
                        : "periods reserved for orientation and baseline"}
                    </p>
                  )}
                  {plan.adjusted && (
                    <p className="mt-1 text-muted-foreground">
                      {lang === "sw"
                        ? `Shughuli zote zimepangwa katika vipindi ${plan.capacity} badala ya ${plan.requested} vya awali. Hakiki muda kabla ya kuendelea.`
                        : `All activities fit into ${plan.capacity} available periods. The source lists ${plan.requested}. Review the shorter allocations before continuing.`}
                    </p>
                  )}
                </div>
              )
            )}
            {cat.layout === "logbook" && (
              <div className="grid gap-2 rounded-lg border p-3 sm:col-span-2">
                <p className="text-sm font-semibold">Logbook dates</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    className="h-auto min-h-9 whitespace-normal px-2"
                    type="button"
                    variant={logDates === "auto" ? "default" : "outline"}
                    onClick={() => setLogDates("auto")}
                  >
                    From school calendar
                  </Button>
                  <Button
                    className="h-auto min-h-9 whitespace-normal px-2"
                    type="button"
                    variant={logDates === "blank" ? "default" : "outline"}
                    onClick={() => setLogDates("blank")}
                  >
                    Leave blank
                  </Button>
                </div>
              </div>
            )}
            {content.isError && (
              <p role="alert" className="text-destructive">
                Could not load topics.{" "}
                <Button variant="link" onClick={() => void content.refetch()}>
                  Retry
                </Button>
              </p>
            )}
            {f.subject_id && f.class_id && content.data && content.data.topics.length === 0 && (
              <p className="text-sm text-destructive sm:col-span-2">{t("noContent")}</p>
            )}
          </div>
        )}
        {step === 2 && (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant={custom ? "outline" : "default"} onClick={() => setCustom(false)}>
                {t("defaultArr")}
              </Button>
              <Button variant={custom ? "default" : "outline"} onClick={() => setCustom(true)}>
                {t("customArr")}
              </Button>
              <Button className="ml-auto" onClick={() => setStep(3)}>
                {t("next")}
              </Button>
            </div>
            {custom && (
              <p className="mt-3 text-xs text-muted-foreground">
                Tick topics in the order you will teach them. Unticked topics follow in the usual
                order.
              </p>
            )}
            <ol className="mt-4 space-y-2">
              {groups
                .map((_, g) => g)
                .map((g) => {
                  const grp = groups[g] ?? [];
                  const first = grp[0];
                  if (!first) return null;
                  const pos = picked.indexOf(g);
                  const periods = grp.reduce((n, x) => n + x.periods, 0);
                  return (
                    <li
                      key={first.id}
                      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg border p-3"
                    >
                      {custom ? (
                        <label className="relative flex size-6 shrink-0 cursor-pointer items-center justify-center">
                          <Checkbox
                            checked={pos >= 0}
                            onCheckedChange={() => togglePick(g)}
                            aria-label={`Choose ${first.main_activity}`}
                            className="size-6 [&_svg]:hidden"
                          />
                          {pos >= 0 && (
                            <span className="pointer-events-none absolute text-xs font-bold text-primary-foreground">
                              {pos + 1}
                            </span>
                          )}
                        </label>
                      ) : (
                        <span className="w-6 text-center text-sm font-semibold">{g + 1}</span>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">{first.main_activity}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {grp.length > 1 ? `${grp.length} parts · ` : ""}
                          {first.specific_competence} · {periods} periods
                        </p>
                      </div>
                    </li>
                  );
                })}
            </ol>
          </div>
        )}
        {step === 3 && (
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="ph">{t("phone")}</Label>
              <Input
                id="ph"
                inputMode="tel"
                placeholder="0712 345 678"
                value={f.phone_number}
                onChange={(e) => {
                  if (detectNetwork(e.target.value) !== detectNetwork(f.phone_number))
                    setPaymentProvider("");
                  set("phone_number")(e);
                }}
              />
              <p className="text-xs text-muted-foreground">
                {lang === "sw"
                  ? "Weka namba utakayotumia kulipia na kurejesha hati. Msimamizi ataona jina lako, shule, simu na hali ya hakiki na malipo."
                  : "Use the number you’ll pay with to recover this document. The administrator can see your name, school, phone number, preview activity and payment status."}
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label>Mobile money network</Label>
              <Select
                value={paymentProvider || detectNetwork(f.phone_number)}
                onValueChange={(v) => setPaymentProvider(v as MobileNetwork)}
              >
                <SelectTrigger aria-label="Mobile money network">
                  <SelectValue placeholder={lang === "sw" ? "Chagua mtandao" : "Choose network"} />
                </SelectTrigger>
                <SelectContent>
                  {MOBILE_NETWORKS.map((network) => (
                    <SelectItem key={network.id} value={network.id}>
                      {network.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {lang === "sw"
                  ? "Lipa Namba pekee. Hakiki mtandao na ubadilishe ikihitajika."
                  : "Lipa Namba only. Check the suggested network and change it if needed."}
              </p>
            </div>
          </div>
        )}
      </div>
      <div className="mt-4 flex justify-between">
        <Button variant="ghost" disabled={step === 1} onClick={() => setStep(step - 1)}>
          {t("back")}
        </Button>
        {step < 3 ? (
          <Button
            disabled={step === 1 && (!step1Ok || !content.data?.topics.length)}
            onClick={() => setStep(step + 1)}
          >
            {t("next")}
          </Button>
        ) : (
          <Button
            disabled={
              busy ||
              !(paymentProvider || detectNetwork(f.phone_number)) ||
              !/^(\+?255|0)[67]\d{8}$/.test(f.phone_number.replace(/\s/g, ""))
            }
            onClick={submit}
          >
            {busy ? "…" : t("generate")}
          </Button>
        )}
      </div>
    </main>
  );
}
