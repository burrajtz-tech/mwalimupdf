/** Normalises a school name so "Mahiwa  ss" and "MAHIWA SS" match. */
export function normalizeSchool(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** A recovery lookup must name the same school the teacher entered on the document. */
export function schoolMatches(entered: string, stored: string | null | undefined): boolean {
  const a = normalizeSchool(entered);
  return a.length > 0 && a === normalizeSchool(stored ?? "");
}
