import { describe, expect, it } from "vitest";
import { documentFileName } from "@/lib/doc-name";
describe("documentFileName", () => {
  it("uses document, subject, class and teacher", () => {
    expect(documentFileName("Scheme of Work", "Physics", "Form One", "John Burra")).toBe(
      "scheme of work physics f1 john burra.pdf",
    );
    expect(documentFileName("Lesson Plan", "Kiswahili", "Standard Three", "Asha")).toBe(
      "lesson plan kiswahili std3 asha.pdf",
    );
    expect(documentFileName("Lesson Plan", "Kiswahili", "Darasa la Tatu", "Asha")).toBe(
      "lesson plan kiswahili std3 asha.pdf",
    );
  });
});
