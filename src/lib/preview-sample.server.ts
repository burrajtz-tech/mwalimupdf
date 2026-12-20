// A browser-independent, limited sample. Only visible text enters the image.
// Never serialize the full programme, workbook, payment details or order token.
import { makeProgramme } from "./programme";
import { stageText } from "./lesson-defaults";
import { docLabel } from "./document-language";
import { visibleContentPages } from "./document-preview";
import type { PreviewInput } from "./preview-pages.server";

type Row = [string, string];
function escapeText(text: string) {
  return text
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, " ")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
function lines(text: string, width: number) {
  const words = text
    .trim()
    .replace(/\s+/g, " ")
    .match(new RegExp(".{1," + width + "}(?: |$)|.{1," + width + "}", "gu")) ?? [""];
  return words.length > 6 ? [...words.slice(0, 5), words[5]!.trimEnd() + "…"] : words;
}
function image(title: string, rows: Row[], page: number) {
  const cells: string[] = [];
  let y = 94;
  for (const [label, value] of rows) {
    const left = lines(label, 21),
      right = lines(value || "—", 65);
    const height = 22 * Math.max(left.length, right.length) + 24;
    cells.push(
      `<rect x="32" y="${y}" width="936" height="${height}" fill="white" stroke="#8895a6"/><rect x="33" y="${y + 1}" width="232" height="${height - 2}" fill="#eef3fa"/>`,
    );
    for (const [index, column] of [left, right].entries()) {
      column.forEach((line, i) =>
        cells.push(
          `<text x="${index ? 281 : 44}" y="${y + 28 + i * 22}" font-weight="${index ? 400 : 700}">${escapeText(line)}</text>`,
        ),
      );
    }
    y += height;
  }
  const h = y + 44;
  const marks = Array.from(
    { length: Math.ceil(y / 245) },
    (_, i) =>
      `<text x="500" y="${165 + i * 245}" text-anchor="middle" transform="rotate(-12 500 ${165 + i * 245})">MwalimuPDF · PREVIEW</text>`,
  ).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${h}" viewBox="0 0 1000 ${h}" font-family="Arial,sans-serif" font-size="17" fill="#192639"><rect width="100%" height="100%" fill="white"/><text x="32" y="57" font-size="26" font-weight="700">${escapeText(title)}</text><text x="968" y="57" text-anchor="end" fill="#0066bf">MwalimuPDF · ${page}</text>${cells.join("")}<g fill="#0066bf" opacity=".16" font-size="50" font-weight="700">${marks}</g></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

export function samplePreview(props: PreviewInput) {
  const { header, items, terms, options, periodsPerWeek, periodMinutes, layout } = props;
  const lang = items[0]?.language === "sw" ? "sw" : "en";
  const t = (key: string) => docLabel(key, lang);
  const plan = makeProgramme({
    items,
    terms,
    klass: header.klass,
    subject: header.subject,
    year: parseInt(String(header.year), 10),
    advanced: String(header.year).includes("/"),
    orientation: options?.orientation_weeks ?? 0,
    slots: options?.teaching_slots ?? [],
    periodsPerWeek,
    minutes: periodMinutes,
  });
  if (plan.shortage) throw new Error("Check the calendar and teaching periods.");
  const lesson = layout === "lesson_plan",
    log = layout === "logbook";
  const title = t(lesson ? "LESSON PLAN" : log ? "SUBJECT LOGBOOK" : "SCHEME OF WORK");
  const samples = lesson
    ? visibleContentPages(plan.lessons, true)
    : visibleContentPages(plan.rows, true);
  if (!samples.length) throw new Error("No teaching activities available.");
  const pages = samples.map((sample, i) => {
    const item = "item" in sample ? sample.item : sample;
    const rows: Row[] = [
      [t("Subject"), [header.subject, header.klass, header.year].join(" · ")],
      [t("Name of school"), header.school],
      [t("Teacher's name"), header.teacher],
      [t("Main Competence"), item.main_competence],
      [t("Specific Competence"), item.specific_competence],
      [t("Main Activity"), item.main_activity],
      [t("Specific Activities"), item.specific_activities.join(" · ")],
    ];
    if ("item" in sample) {
      const stages: Record<string, { teach: string; learn: string; assess: string }> =
        sample.stageContent
          ? Object.fromEntries(sample.stageContent.map((s) => [s.name, s]))
          : stageText(item, lang);
      for (const stage of sample.stages) {
        const text = stages[stage.name];
        rows.push([
          t(stage.name === "Realization" ? "Realisation" : stage.name) +
            " · " +
            stage.minutes +
            " min",
          [text?.teach, text?.learn, text?.assess].filter(Boolean).join(" · "),
        ]);
      }
    } else if (!log) {
      rows.push(
        [t("Periods"), String(sample.periods)],
        [t("Teaching and Learning Methods"), item.methods],
        [t("Teaching and Learning Resources"), item.resources],
        [t("Assessment criteria"), item.assessment],
        [t("Ref"), item.reference],
      );
    }
    return image(title, rows, i + 1);
  });
  // Only a rendering browser can measure the final table pagination.
  return { pages, total: lesson ? plan.lessons.length : null, simplified: true };
}
