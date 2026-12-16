import { yearRange } from "./academic-year";
import type { Term } from "./schedule";

export const isFormOne = (name: string) =>
  /^(?:form\s*(?:one|i|1)|kidato\s+(?:cha\s+)?(?:kwanza|i|1))$/i.test(name.trim());

// This is a scheduling rule, independent of the historical NECTA workbook layout.
export const endsInOctober = (name: string) =>
  /^(?:(?:standard|std)\s*(?:four|seven|iv|vii|4|7)|darasa\s+(?:la\s+)?(?:nne|saba|iv|vii|4|7)|form\s*(?:two|four|ii|iv|2|4)|kidato\s+(?:cha\s+)?(?:pili|nne|ii|iv|2|4))$/i.test(
    name.trim(),
  );

export function programmeTerms(
  terms: Term[],
  name: string,
  year: number,
  advanced = false,
): Term[] {
  const range = yearRange(year, advanced ? "A-Level" : "");
  // Week two is October 8–14. 14 October is itself excluded if marked as a holiday.
  const until = endsInOctober(name) ? year + "-10-14" : range.to;
  return terms
    .filter((t) => t.start_date <= until && t.end_date >= range.from)
    .map((t) => ({
      ...t,
      start_date: t.start_date < range.from ? range.from : t.start_date,
      end_date: t.end_date > until ? until : t.end_date,
    }));
}

export function validOrientation(name: string, weeks: number) {
  return Number.isInteger(weeks) && weeks >= 0 && weeks <= 8 && (!weeks || isFormOne(name));
}
