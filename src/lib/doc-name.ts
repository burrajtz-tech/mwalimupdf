const NUM: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  kwanza: 1,
  pili: 2,
  tatu: 3,
  nne: 4,
  tano: 5,
  sita: 6,
  saba: 7,
};
/** "Form One" → "f1", "Standard Three" / "Darasa la Tatu" → "std3". */
export function shortClass(name: string) {
  const lower = name.trim().toLowerCase();
  const d = lower.match(/^darasa\s+la\s+(\w+)$/);
  if (d) return `std${NUM[d[1] ?? ""] ?? d[1]}`;
  const m = lower.match(/^(form|standard)\s+(\w+)$/);
  if (!m) return lower;
  const n = NUM[m[2] ?? ""] ?? m[2];
  return `${m[1] === "form" ? "f" : "std"}${n}`;
}
/** Download filename: document, subject, class and teacher, e.g. "scheme of work physics f1 john burra.pdf". */
export function documentFileName(doc: string, subject: string, klass: string, teacher: string) {
  const base = [doc, subject, shortClass(klass), teacher]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return base.replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, " ") + ".pdf";
}
