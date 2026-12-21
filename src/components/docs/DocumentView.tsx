import { lessonRemarks } from "@/lib/lesson-guide";
import { stageText as defaultStages } from "@/lib/lesson-defaults";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  cleanField,
  oneCell,
  schemeCellText,
  fmtDate,
  lessonDates,
  tieReference,
  withBreaks,
  type SchemePageSeen,
  type TeachingSlot,
  type Item,
  type Term,
} from "@/lib/schedule";

import { makeProgramme } from "@/lib/programme";
import { weeklyData, type DocumentLanguage } from "@/lib/weekly-workbook";
import { docLabel, calendarLabel } from "@/lib/document-language";
import { showDocumentCover, visibleContentPages } from "@/lib/document-preview";
import type { MobileNetwork } from "@/lib/payment-methods";

export type DocHeader = {
  teacher: string;
  school: string;
  subject: string;
  klass: string;
  year: number | string;
};
export type DocOptions = {
  orientation_weeks?: number;
  textbook_references?: string[];
  textbook_reference?: string;
  teaching_slots?: TeachingSlot[];
  teaching_days?: number[];
  start_time?: string;
  end_time?: string;
  registered_girls?: number;
  registered_boys?: number;
  logbook_dates?: "auto" | "blank";
  payment_provider?: MobileNetwork;
};
type Props = {
  layout: string;
  header: DocHeader;
  items: Item[];
  terms: Term[];
  periodsPerWeek: number;
  periodMinutes: number;
  locked: boolean;
  options?: DocOptions;
  language?: DocumentLanguage;
};

type PlannedProps = Omit<Props, "items"> & {
  legacy: boolean;
  truncated?: boolean;
  programme: Pick<ReturnType<typeof makeProgramme>, "rows" | "lessons">;
};
const MM = 96 / 25.4;
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function Page({
  children,
  landscape,
  locked,
  fixed = false,
  compact = false,
  running,
  language = "en",
}: {
  children: ReactNode;
  landscape: boolean;
  locked: boolean;
  fixed?: boolean;
  compact?: boolean;
  running?: DocHeader;
  language?: DocumentLanguage;
}) {
  const sw = language === "sw";
  const h = landscape ? "210mm" : "297mm";
  return (
    <div
      data-preview-interior={locked ? "" : undefined}
      data-orientation={landscape ? "landscape" : "portrait"}
      className="doc-page relative mx-auto mb-6 overflow-hidden bg-paper text-ink shadow-lg"
      style={{
        boxSizing: "border-box",
        width: landscape ? "297mm" : "210mm",
        ...(fixed ? { height: h } : { minHeight: h }),
        padding: compact ? "10mm" : "12mm",
        fontFamily: "'Times New Roman', serif",
        fontSize: compact ? "10pt" : "10.5pt",
        lineHeight: compact ? 1.3 : undefined,
      }}
    >
      {running && (
        <div
          data-running-header
          className="absolute inset-x-0 flex justify-between border-b border-ink/40 font-bold uppercase"
          style={{
            top: compact ? "3mm" : "4mm",
            marginInline: compact ? "10mm" : "12mm",
            fontSize: "8pt",
            paddingBottom: "0.5mm",
          }}
        >
          <span className="max-w-[48%] break-words">
            {sw ? "Shule" : "School"}: {running.school}
          </span>
          <span className="max-w-[48%] break-words text-right">
            {sw ? "Mwalimu" : "Teacher"}: {running.teacher}
          </span>
        </div>
      )}
      {running && (
        <div
          data-running-footer
          className="absolute inset-x-0 flex justify-between border-t border-ink/40 uppercase"
          style={{
            bottom: compact ? "3mm" : "4mm",
            marginInline: compact ? "10mm" : "12mm",
            fontSize: "7.5pt",
            paddingTop: "0.5mm",
          }}
        >
          <span className="max-w-[48%] break-words">
            {sw ? "Shule" : "School"}: {running.school}
          </span>
          <span className="max-w-[48%] break-words text-right">
            {sw ? "Mwalimu" : "Teacher"}: {running.teacher}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

/** Measure the same page-scoped compact cells that preview and exports render. */
function PagedTable({
  head,
  rows,
  first,
  locked,
  running,
  colgroup,
  fontSize = "8.5pt",
  language = "en",
  tight = false,
  truncated,
  contentSignature = "",
}: {
  truncated?: boolean;
  contentSignature?: string;
  tight?: boolean;
  head: ReactNode;
  rows: {
    key: string;
    node: ReactNode | ((firstOnPage: boolean, seen: SchemePageSeen) => ReactNode);
  }[];
  first?: ReactNode;
  locked: boolean;
  running?: DocHeader;
  colgroup?: ReactNode;
  fontSize?: string;
  language?: DocumentLanguage;
}) {
  const measureRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<number[][]>(() => chunk(rows.length, 6));
  const sig = rows.map((r) => r.key).join("|") + contentSignature;
  useIsoLayoutEffect(() => {
    const el = measureRef.current;
    const source = el?.querySelector("table");
    if (!el || !source) return;
    const avail = (210 - 24) * MM - 14;
    const firstH = el.querySelector("[data-first]")?.getBoundingClientRect().height ?? 0;
    const trs = Array.from(source.querySelectorAll("tbody > tr"));
    const probe = source.cloneNode(true) as HTMLTableElement;
    const body = probe.querySelector("tbody");
    if (!body) return;
    body.replaceChildren();
    el.appendChild(probe);
    const out: number[][] = [];
    let cur: number[] = [];
    let seen: SchemePageSeen = new Map();
    const append = (tr: Element) => {
      const copy = tr.cloneNode(true) as HTMLTableRowElement;
      if (copy.hasAttribute("data-scheme-break")) seen.clear();
      copy.querySelectorAll<HTMLElement>("[data-scheme-field]").forEach((cell) => {
        const text = schemeCellText(
          cell.dataset["schemeText"] ?? "",
          cell.dataset["schemeField"] ?? "",
          seen,
        );
        cell.textContent = text;
        cell.classList.toggle("merge-cont", !text);
      });
      body.appendChild(copy);
      return copy;
    };
    try {
      trs.forEach((tr, i) => {
        const copy = append(tr);
        const height = probe.getBoundingClientRect().height + (out.length === 0 ? firstH : 0);
        if (cur.length && height > avail) {
          copy.remove();
          out.push(cur);
          cur = [];
          seen = new Map();
          body.replaceChildren();
          append(tr); // A new page restores all of this row's active entries.
        }
        cur.push(i);
      });
      if (cur.length || !out.length) out.push(cur);
      // A short, capped sample may fit on one sheet despite more weeks being locked.
      setPages(
        locked && truncated && out.length === 1
          ? chunk(rows.length, Math.ceil(rows.length / 2))
          : out,
      );
    } finally {
      probe.remove();
    }
  }, [sig, fontSize, tight, language, locked, truncated]);
  const table = (idx: number[], measure = false) => {
    const seen: SchemePageSeen = new Map();
    return (
      <table
        className={`doc-table ${tight ? "doc-table-tight" : ""}`}
        style={{
          fontSize,
          tableLayout: colgroup ? "fixed" : undefined,
          lineHeight: tight ? 1.15 : undefined,
        }}
      >
        {colgroup}
        <thead>{head}</thead>
        <tbody>
          {idx.map((i, n) => {
            const r = rows[i];
            return r ? (
              <FragmentRow key={r.key}>
                {typeof r.node === "function"
                  ? r.node(n === 0, measure ? new Map() : seen)
                  : r.node}
              </FragmentRow>
            ) : null;
          })}
        </tbody>
      </table>
    );
  };
  return (
    <>
      <div
        ref={measureRef}
        aria-hidden
        className="no-print"
        style={{
          position: "absolute",
          left: -20000,
          top: 0,
          visibility: "hidden",
          width: "297mm",
          padding: "12mm",
          boxSizing: "border-box",
          fontFamily: "'Times New Roman', serif",
          fontSize: "10.5pt",
        }}
      >
        {first && <div data-first>{first}</div>}
        {table(
          rows.map((_, i) => i),
          true,
        )}
      </div>
      {visibleContentPages(pages, locked).map((idx, p) => (
        <Page
          key={p}
          landscape
          locked={locked}
          fixed
          language={language}
          {...(running ? { running } : {})}
        >
          {p === 0 && first}
          {table(idx)}
        </Page>
      ))}
      {locked && <span hidden data-total-pages={pages.length} />}
    </>
  );
}
const FragmentRow = ({ children }: { children: ReactNode }) => <>{children}</>;
function chunk(n: number, size: number) {
  const out: number[][] = [];
  for (let i = 0; i < n; i += size)
    out.push(Array.from({ length: Math.min(size, n - i) }, (_, k) => i + k));
  return out.length ? out : [[]];
}

const up = (s: string) => s.toUpperCase();
const formValue = (klass: string, language: DocumentLanguage) => {
  const name = klass.replace(/^form\s+/i, "");
  if (language !== "sw" || name === klass) return name;
  const names: Record<string, string> = {
    One: "cha Kwanza",
    Two: "cha Pili",
    Three: "cha Tatu",
    Four: "cha Nne",
    Five: "cha Tano",
    Six: "cha Sita",
  };
  return names[name] ?? name;
};
function Cover({
  title,
  header,
  landscape,
  locked,
  term = "1st & 2nd",
  language = "en",
}: {
  title: string;
  header: DocHeader;
  landscape: boolean;
  locked: boolean;
  term?: string;
  language?: DocumentLanguage;
}) {
  const t = (text: string) => docLabel(text, language);
  return (
    <Page landscape={landscape} locked={locked} fixed>
      <div
        className="flex h-full flex-col items-center justify-center text-center"
        style={{ fontSize: "14pt" }}
      >
        <p className="font-bold">{t("PRIME MINISTER'S OFFICE,")}</p>
        <p className="font-bold">{t("REGIONAL ADMINISTRATION AND LOCAL GOVERNMENT")}</p>
        <p className="mt-10 text-3xl font-bold underline">{t(title)}</p>
        <div className="mt-12 space-y-3 text-left font-bold">
          <p>
            {t("TEACHER`S NAME")}: {up(header.teacher)}
          </p>
          <p>
            {t("SCHOOL`S NAME")}: {up(header.school)}
          </p>
          <p>
            {t("SUBJECT")}: {up(header.subject)}
          </p>
          <p>
            {t("CLASS")}: {up(header.klass)}
          </p>
          <p>
            {t("TERM")}: {language === "sw" ? "I na II" : term}
          </p>
          <p>
            {t("YEAR")}: {header.year}
          </p>
        </div>
      </div>
    </Page>
  );
}

function breakLabel(
  b: { name: string; period_type: string; start: string; end: string },
  language: DocumentLanguage,
) {
  const kind =
    b.period_type === "examination"
      ? "EXAMINATIONS"
      : b.period_type === "holiday"
        ? "HOLIDAY"
        : "BREAK";
  const f = (s: string) => fmtDate(new Date(s + "T00:00:00Z"));
  return `${up(b.name)}${up(b.name).includes(kind) ? "" : ` — ${docLabel(kind, language)}`} (${f(b.start)} – ${f(b.end)})`;
}

function schemeRows(programme: PlannedProps["programme"], terms: Term[], truncated = false) {
  const rows = withBreaks(programme.rows, terms);
  // A shortened preview may end weeks before the actual final activity.
  if (truncated || !rows.length) return rows;
  return [...rows, { kind: "final" as const, id: "scheme-final-exams" }];
}

const isLegacy = (items: Item[]) =>
  items.length > 0 && weeklyData(items[0]?.document_data)?.format === "legacy";

function LegacyScheme({
  truncated,
  header,
  terms,
  programme,
  locked,
  options,
  language = "en",
}: PlannedProps) {
  const t = (text: string) => docLabel(text, language);
  const rows = schemeRows(programme, terms, truncated);
  const cols = [
    "Competence",
    "General Objective",
    "Month",
    "Week",
    "Periods",
    "Main Topic",
    "Sub-topic",
    "Teaching Activities",
    "Learning Activities",
    "Teaching and Learning Resources",
    "References",
    "Assessment tools",
    "Remarks",
  ];
  const MERGED = new Set(["main_competence", "specific_competence", "main_activity"]);
  const cell = (text: string, field: string, seen: SchemePageSeen) => {
    if (!MERGED.has(field)) return <td>{schemeCellText(text, field, new Map())}</td>;
    const value = schemeCellText(text, field, seen);
    return (
      <td
        data-scheme-field={field}
        data-scheme-text={text}
        className={value ? undefined : "merge-cont"}
      >
        {value}
      </td>
    );
  };
  return (
    <>
      {showDocumentCover(locked) && (
        <Cover
          title="SCHEME OF WORK"
          header={header}
          landscape
          locked={false}
          language={language}
        />
      )}
      <PagedTable
        truncated={!!truncated}
        contentSignature={JSON.stringify([rows, header, language, "legacy"])}
        locked={locked}
        running={header}
        language={language}
        fontSize="7.5pt"
        tight
        colgroup={
          <colgroup>
            {[8, 8, 4, 4, 3, 8, 9, 13, 12, 10, 8, 9, 4].map((w, i) => (
              <col key={i} style={{ width: `${w}%` }} />
            ))}
          </colgroup>
        }
        head={
          <tr>
            {cols.map((h) => (
              <th key={h} style={{ lineHeight: 1.1 }}>
                {t(h)}
              </th>
            ))}
          </tr>
        }
        rows={rows.map((r) =>
          "kind" in r
            ? {
                key: r.id,
                node: (_first: boolean, seen: SchemePageSeen) => {
                  seen.clear();
                  return (
                    <tr data-scheme-break>
                      <td colSpan={13} className="text-center font-bold bg-muted">
                        {r.kind === "final" ? "REVISIONS & FINAL EXAMS" : breakLabel(r, language)}
                      </td>
                    </tr>
                  );
                },
              }
            : {
                key: r.id,
                node: (_first: boolean, seen: SchemePageSeen) => (
                  <tr>
                    {cell(r.main_competence, "main_competence", seen)}
                    {cell(r.specific_competence, "specific_competence", seen)}
                    <td>{calendarLabel(r.month, language)}</td>
                    <td>{calendarLabel(r.weeks, language)}</td>
                    <td>{r.periods}</td>
                    {cell(r.main_activity, "main_activity", seen)}
                    {cell(r.specific_activities.join("\n"), "specific_activities", seen)}
                    {cell(r.methods, "methods", seen)}
                    {cell(weeklyData(r.document_data)?.learning ?? "", "learning", seen)}
                    {cell(r.resources, "resources", seen)}
                    {cell(bookReference(r, header, language, options), "reference", seen)}
                    {cell(r.assessment, "assessment", seen)}
                    {cell(weeklyData(r.document_data)?.remarks ?? "", "remarks", seen)}
                  </tr>
                ),
              },
        )}
      />
    </>
  );
}

function bookReference(
  item: Item,
  header: DocHeader,
  language: DocumentLanguage,
  options?: DocOptions,
) {
  if (item.id.startsWith("orientation-")) return item.reference;
  return (
    options?.textbook_references?.join("; ") ||
    options?.textbook_reference?.trim() ||
    tieReference(item.reference, header.subject, header.klass, language)
  );
}

function Scheme(props: PlannedProps) {
  if (props.legacy) return <LegacyScheme {...props} />;
  const { header, programme, terms, locked, options, truncated, language = "en" } = props;
  const t = (text: string) => docLabel(text, language);
  const rows = schemeRows(programme, terms, truncated);
  const cols = [
    "Main Competence",
    "Specific Competence",
    "Learning Activities",
    "Specific Learning Activities",
    "Month",
    "Week",
    "Number of Periods",
    "Teaching and Learning Methods",
    "Teaching and Learning Resources",
    "Assessment Tools / Methods",
    "References",
    "Remarks",
  ];
  const first = (
    <div style={{ paddingBottom: "3mm" }}>
      <p className="text-center text-lg font-bold underline">{t("SCHEME OF WORK")}</p>
      <div className="mt-1 grid grid-cols-2 gap-x-6">
        <p>
          <b>{t("Name of school")}:</b> {header.school}
        </p>
        <p>
          <b>{t("Teacher's name")}:</b> {header.teacher}
        </p>
        <p>
          <b>{t("Subject")}:</b> {header.subject}
        </p>
        <p>
          <b>{t("Year")}:</b> {header.year}
          {"\u3000 "}
          <b>{t("Term")}:</b> {language === "sw" ? "I na II" : "I & II"}
          {"\u3000 "}
          <b>{t(/^form/i.test(header.klass) ? "Form" : "Class")}:</b>{" "}
          {formValue(header.klass, language)}
        </p>
      </div>
    </div>
  );
  // Only competences and learning activities merge; columns after them are written in full on every row.
  const MERGED = new Set(["main_competence", "specific_competence", "main_activity"]);
  const cell = (text: string, field: string, seen: SchemePageSeen) => {
    if (["specific_activities", "methods", "assessment", "resources"].includes(field)) {
      const entries = [
        ...new Set(
          oneCell(text)
            .split(/\n+/)
            .map((line) => line.trim())
            .filter(Boolean),
        ),
      ];
      return (
        <td>
          {entries.map((entry, i) => (
            <div key={i}>
              {field === "specific_activities" && entries.length > 1 ? i + 1 + ". " : ""}
              {entry}
            </div>
          ))}
        </td>
      );
    }
    if (!MERGED.has(field)) return <td>{schemeCellText(text, field, new Map())}</td>;
    const value = schemeCellText(text, field, seen);
    return (
      <td
        data-scheme-field={field}
        data-scheme-text={text}
        className={value ? undefined : "merge-cont"}
      >
        {value}
      </td>
    );
  };
  return (
    <>
      {showDocumentCover(locked) && (
        <Cover
          title="SCHEME OF WORK"
          header={header}
          landscape
          locked={false}
          language={language}
        />
      )}
      <PagedTable
        truncated={!!truncated}
        first={first}
        contentSignature={JSON.stringify([
          rows,
          header,
          language,
          options?.textbook_references,
          options?.textbook_reference,
        ])}
        locked={locked}
        running={header}
        language={language}
        fontSize="8pt"
        tight
        colgroup={
          <colgroup>
            {[9, 9, 10, 16, 4, 4, 5, 10, 11, 9, 8, 5].map((w, i) => (
              <col key={i} style={{ width: `${w}%` }} />
            ))}
          </colgroup>
        }
        head={
          <tr>
            {cols.map((h) => (
              <th key={h} style={{ lineHeight: 1.1 }}>
                {t(h)}
              </th>
            ))}
          </tr>
        }
        rows={rows.map((r) =>
          "kind" in r
            ? {
                key: r.id,
                node: (_first: boolean, seen: SchemePageSeen) => {
                  seen.clear();
                  return (
                    <tr data-scheme-break>
                      <td colSpan={12} className="text-center font-bold bg-muted">
                        {r.kind === "final" ? "REVISIONS & FINAL EXAMS" : breakLabel(r, language)}
                      </td>
                    </tr>
                  );
                },
              }
            : {
                key: r.id,
                node: (_first: boolean, seen: SchemePageSeen) => (
                  <tr>
                    {cell(r.main_competence, "main_competence", seen)}
                    {cell(r.specific_competence, "specific_competence", seen)}
                    {cell(r.main_activity, "main_activity", seen)}
                    {cell(r.specific_activities.join("\n"), "specific_activities", seen)}
                    {cell(calendarLabel(r.month, language), "month", seen)}
                    <td>{calendarLabel(r.weeks, language)}</td>
                    <td>{r.periods}</td>
                    {cell(r.methods, "methods", seen)}
                    {cell(r.resources, "resources", seen)}
                    {cell(r.assessment, "assessment", seen)}
                    {cell(bookReference(r, header, language, options), "reference", seen)}
                    {cell(weeklyData(r.document_data)?.remarks ?? "", "remarks", seen)}
                  </tr>
                ),
              },
        )}
      />
    </>
  );
}

function Reflection({ item, language }: { item: Item; language: DocumentLanguage }) {
  return (
    <p className="mt-2" style={{ lineHeight: 1.55 }}>
      <b>{docLabel("Remarks", language)}</b>{" "}
      {lessonRemarks(item.specific_activities, language === "sw", item.main_activity)}
    </p>
  );
}

function FitLesson({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const available = (297 - 20) * MM - 12;
    let font = 10.5;
    el.style.fontSize = `${font}pt`;
    while (el.getBoundingClientRect().height > available && font > 6) {
      font -= 0.25;
      el.style.fontSize = `${font}pt`;
    }
  }, [children]);
  return (
    <div ref={ref} className="lesson-content" style={{ fontSize: "9.5pt" }}>
      {children}
    </div>
  );
}

function LessonPlans({
  header,
  terms,
  periodMinutes,
  programme,
  locked,
  options = {},
  language = "en",
}: PlannedProps) {
  const t = (text: string) => docLabel(text, language);
  const all = programme.lessons;
  const dates =
    !options.teaching_slots?.length && options.teaching_days?.length
      ? lessonDates(all, options.teaching_days, terms)
      : options.teaching_slots?.length
        ? all.map((l) => l.date)
        : [];
  const lessons = visibleContentPages(all, locked);

  const rg = options.registered_girls ?? 0,
    rb = options.registered_boys ?? 0;
  const hasReg = rg + rb > 0;
  const legacyTime =
    options.start_time && options.end_time ? `${options.start_time} – ${options.end_time}` : "";
  return (
    <>
      {showDocumentCover(locked) && (
        <Cover
          title="LESSON PLAN"
          header={header}
          landscape={false}
          locked={false}
          language={language}
        />
      )}
      {lessons.map((l, idx) => {
        const date = dates[idx];
        const legacy = weeklyData(l.item.document_data)?.format === "legacy";
        const time = l.start && l.end ? `${l.start} – ${l.end}` : legacyTime;
        const st: Record<string, { teach: string; learn: string; assess: string }> = l.stageContent
          ? Object.fromEntries(l.stageContent.map((s) => [s.name, s]))
          : defaultStages(l.item, language);
        return (
          <Page
            key={l.no}
            landscape={false}
            locked={locked}
            fixed
            compact
            running={header}
            language={language}
          >
            <FitLesson>
              <p className="text-center text-lg font-bold underline">{t("LESSON PLAN")}</p>
              <table className="doc-table mt-2">
                <tbody>
                  <tr>
                    <td colSpan={2}>
                      <b>{t("Name of school")}:</b> {header.school}
                    </td>
                    <td colSpan={2}>
                      <b>{t("Teacher's name")}:</b> {header.teacher}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <b>{t(/^form/i.test(header.klass) ? "Form" : "Class")}:</b>{" "}
                      {formValue(header.klass, language)}
                    </td>
                    <td>
                      <b>{t("Subject")}:</b> {header.subject}
                    </td>
                    <td>
                      <b>{t("Date")}:</b> {date ? fmtDate(date) : ""}
                    </td>
                    <td>
                      <b>{t("Time")}:</b> {time || "________"}{" "}
                      <span className="text-[8pt]">({l.periods * periodMinutes} min)</span>
                    </td>
                  </tr>
                </tbody>
              </table>
              <table className="doc-table mt-2 text-center">
                <thead>
                  <tr>
                    <th colSpan={6} style={{ textAlign: "center" }}>
                      {t("Number of students")}
                    </th>
                  </tr>
                  <tr>
                    <th colSpan={3} style={{ textAlign: "center" }}>
                      {t("Registered")}
                    </th>
                    <th colSpan={3} style={{ textAlign: "center" }}>
                      {t("Present")}
                    </th>
                  </tr>
                  <tr>
                    <th>{t("Girls")}</th>
                    <th>{t("Boys")}</th>
                    <th>{t("Total")}</th>
                    <th>{t("Girls")}</th>
                    <th>{t("Boys")}</th>
                    <th>{t("Total")}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {(hasReg ? [rg, rb, rg + rb, "", "", ""] : ["", "", "", "", "", ""]).map(
                      (v, i) => (
                        <td key={i} className="h-6">
                          {v}
                        </td>
                      ),
                    )}
                  </tr>
                </tbody>
              </table>
              <div className="mt-2 space-y-1">
                {legacy ? (
                  <>
                    <p>
                      <b>{t("Competence")}:</b> {cleanField(l.item.main_competence)}
                    </p>
                    <p>
                      <b>{t("General objective")}:</b> {cleanField(l.item.specific_competence)}
                    </p>
                    <p>
                      <b>{t("Main topic")}:</b> {cleanField(l.item.main_activity)}
                    </p>
                    <p>
                      <b>{t("Sub-topic")}:</b> {cleanField(l.item.specific_activities.join("\n"))}
                    </p>
                    <p>
                      <b>{t("Specific objectives")}:</b> {cleanField(l.objective ?? "")}
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      <b>{t("Main competence")}:</b> {cleanField(l.item.main_competence)}
                    </p>
                    <p>
                      <b>{t("Specific competence")}:</b> {cleanField(l.item.specific_competence)}
                    </p>
                    <p>
                      <b>{t("Main learning activity")}:</b> {cleanField(l.item.main_activity)}
                    </p>
                    <p>
                      <b>{t("Specific learning activity")}:</b>{" "}
                      {cleanField(l.item.specific_activities.join("\n"))}
                    </p>
                  </>
                )}
                <div style={{ minHeight: "11mm" }}>
                  <b>{t("Teaching and learning resources")}:</b> {l.item.resources}
                </div>
                <div style={{ minHeight: "11mm" }}>
                  <b>{t("References")}:</b> {bookReference(l.item, header, language, options)}
                </div>
              </div>
              <p className="mt-1 font-bold">{t("Lesson development processes")}</p>
              <table
                className="doc-table"
                style={{ tableLayout: "fixed", overflowWrap: "anywhere" }}
              >
                <colgroup>
                  {[14, 8, 28, 25, 25].map((w, i) => (
                    <col key={i} style={{ width: w + "%" }} />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    <th>{t("Stages")}</th>
                    <th>{t("Time (min)")}</th>
                    <th>{t("Teaching activities")}</th>
                    <th>{t("Learning activities")}</th>
                    <th>{t("Assessment criteria")}</th>
                  </tr>
                </thead>
                <tbody>
                  {l.stages.map((s) => {
                    const stageText = st[s.name];
                    return (
                      <tr key={s.name} style={{ minHeight: "18mm" }}>
                        <td className="align-top font-bold">
                          {t(s.name === "Realization" ? "Realisation" : s.name)}
                        </td>
                        <td className="align-top">{s.minutes}</td>
                        <td className="align-top whitespace-pre-line">
                          {oneCell(stageText?.teach)}
                        </td>
                        <td className="align-top whitespace-pre-line">
                          {oneCell(stageText?.learn)}
                        </td>
                        <td className="align-top whitespace-pre-line">
                          {oneCell(stageText?.assess)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <Reflection item={l.item} language={language} />
              <div className="mt-4 grid grid-cols-2 gap-8">
                <p>{t("H.O.D signature")}: ____________________</p>
                <p>{t("H.M sign & stamp")}: ____________________</p>
              </div>
            </FitLesson>
          </Page>
        );
      })}
      {locked && <span hidden data-total-pages={all.length} />}
    </>
  );
}
function Logbook({
  truncated,
  header,
  programme,
  locked,
  options = {},
  language = "en",
}: PlannedProps) {
  const t = (text: string) => docLabel(text, language);
  const rows = programme.rows;
  const auto = options.logbook_dates === "auto";
  const cols = [
    "MAIN COMPETENCE",
    "SPECIFIC COMPETENCE",
    "MAIN LEARNING ACTIVITY",
    "SPECIFIC LEARNING ACTIVITY",
    "DATE STARTED",
    "DATE ENDED",
    "SUBJ. TEACHER REMARKS & SIGN.",
    "H.O.D. REMARKS & SIGN.",
    "H.O.S. REMARKS & SIGN.",
  ];
  const first = (
    <>
      <p className="text-center text-lg font-bold">
        {up(header.subject)} — {t("SUBJECT LOGBOOK")} {header.year}
      </p>
      <div className="my-2 grid grid-cols-2 gap-x-8">
        <p>
          <b>{t("Teacher's Name")}:</b> {up(header.teacher)}
        </p>
        <p>
          <b>{t("Subject")}:</b> {header.subject}
        </p>
        <p>
          <b>{t(/^form/i.test(header.klass) ? "Form" : "Class")}:</b>{" "}
          {formValue(header.klass, language)}
        </p>
        <p>
          <b>{t("Term")}:</b> I &amp; II
        </p>
        <p>
          <b>{t("Year")}:</b> {header.year}
        </p>
        <p>
          <b>{t("School")}:</b> {up(header.school)}
        </p>
      </div>
    </>
  );
  return (
    <>
      {showDocumentCover(locked) && (
        <Cover
          title="SUBJECT LOGBOOK"
          header={header}
          landscape
          locked={false}
          language={language}
        />
      )}
      <PagedTable
        truncated={!!truncated}
        contentSignature={JSON.stringify([rows, header, options, language])}
        locked={locked}
        running={header}
        language={language}
        fontSize="8pt"
        first={first}
        colgroup={
          <colgroup>
            {[13, 13, 15, 23, 7, 7, 8, 7, 7].map((w, i) => (
              <col key={i} style={{ width: `${w}%` }} />
            ))}
          </colgroup>
        }
        head={
          <tr>
            {cols.map((h) => (
              <th key={h}>{t(h)}</th>
            ))}
          </tr>
        }
        rows={rows.map((r) => ({
          key: r.id,
          node: (
            <tr>
              <td>{oneCell(r.main_competence)}</td>
              <td>{oneCell(r.specific_competence)}</td>
              <td>{oneCell(r.main_activity)}</td>
              <td>
                {[...new Set(r.specific_activities.map((a) => oneCell(a)).filter(Boolean))].map(
                  (a) => (
                    <div key={a}>{a}</div>
                  ),
                )}
              </td>
              <td>{auto ? fmtDate(r.startDate) : ""}</td>
              <td>{auto ? fmtDate(r.endDate) : ""}</td>
              <td></td>
              <td></td>
              <td></td>
            </tr>
          ),
        }))}
      />
    </>
  );
}

export function DocumentView(props: Props) {
  const language: DocumentLanguage = props.items[0]?.language === "sw" ? "sw" : "en";
  const programme = makeProgramme({
    items: props.items,
    terms: props.terms,
    klass: props.header.klass,
    subject: props.header.subject,
    year: parseInt(String(props.header.year), 10),
    advanced: String(props.header.year).includes("/"),
    periodsPerWeek: props.periodsPerWeek,
    minutes: props.periodMinutes,
    orientation: props.options?.orientation_weeks ?? 0,
    slots: props.options?.teaching_slots ?? [],
  });
  const planned = {
    ...props,
    legacy: isLegacy(props.items),
    terms: programme.terms,
    programme,
    language,
  };
  if (programme.shortage)
    return (
      <p role="alert" className="p-4">
        {language === "sw"
          ? "Vipindi havitoshi kwa shughuli zote. Hakiki kalenda na ratiba."
          : "There are fewer teaching periods than activities. Check the calendar and timetable."}
      </p>
    );
  return <PlannedDocument {...planned} />;
}

export function PlannedDocument(planned: PlannedProps) {
  const props = planned;
  return (
    <div className={`relative ${props.locked ? "print-locked" : ""}`}>
      {props.layout === "lesson_plan" ? (
        <LessonPlans {...planned} />
      ) : props.layout === "logbook" ? (
        <Logbook {...planned} />
      ) : (
        <Scheme {...planned} />
      )}
    </div>
  );
}
