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

/** Groups content rows that share the same main activity (ignoring numbering/case); groups keep first-appearance order. */
export function groupTopics<T extends { id: string; main_activity: string }>(items: T[]) {
  const key = (s: string) =>
    s
      .replace(/^\s*(\(?[a-z]\)|\d+(\.\d+)*\.?)\s+/i, "")
      .trim()
      .toLowerCase();
  const map = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it.main_activity);
    map.set(k, [...(map.get(k) ?? []), it]);
  }
  return [...map.values()];
}
/** Picked groups first in pick order, remaining groups after in default order. */
export function arrangeGroups<T extends { id: string }>(groups: T[][], picked: number[]) {
  const rest = groups.map((_, i) => i).filter((i) => !picked.includes(i));
  return [...picked, ...rest].flatMap((i) => (groups[i] ?? []).map((x) => x.id));
}
