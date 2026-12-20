import { classification } from "./curriculum";
export type Grade = { id: string; name: string; level: string };
export type Pair = {
  key: string;
  grade: Grade;
  subject: { id: string; name: string };
  preset: boolean;
  core: boolean;
};
export function matchesLevel(c: Grade, level: string, medium: string) {
  return (
    c.level === level &&
    (level !== "Primary" || c.name.startsWith("Standard ") === (medium === "en"))
  );
}
export function subjectPair(grade: Grade, subject: { id: string; name: string }): Pair | null {
  const group = classification(subject.name, grade.name)?.group;
  if (
    grade.level === "Primary" &&
    (grade.name.startsWith("Standard ") ? group === "sw" : group === "en")
  )
    return null;
  const core =
    group === "core" ||
    group === "sw" ||
    group === "en" ||
    (grade.level === "Primary" && group === "legacy" && /Seven|Saba/i.test(grade.name)) ||
    (grade.level === "A-Level" && group === "supporting");
  const preset =
    core ||
    (grade.level === "O-Level" && group === "elective") ||
    (grade.level === "A-Level" && group === "advanced");
  return { key: grade.id + ":" + subject.id, grade, subject, core, preset };
}
