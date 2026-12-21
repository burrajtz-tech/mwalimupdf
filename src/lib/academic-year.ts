/** Academic year rules: A-Level runs July–June ("2026/27"); Primary and O-Level run January–December. */
export const isALevel = (level: string | undefined | null) => level === "A-Level";
export function yearLabel(year: number, level?: string | null) {
  return isALevel(level) ? `${year}/${String((year + 1) % 100).padStart(2, "0")}` : String(year);
}
export function yearRange(year: number, level?: string | null) {
  return isALevel(level)
    ? { from: `${year}-07-01`, to: `${year + 1}-06-30` }
    : { from: `${year}-01-01`, to: `${year}-12-31` };
}
