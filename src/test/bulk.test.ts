import { it, expect } from "vitest";
import { bulkQuote, batchOf } from "@/lib/bulk";
import { detectNetwork, lipaInstructions } from "@/lib/payment-methods";
const a = { teacher_name: "Asha", class_id: "1", subject_id: "Math" };
const types = [
  { id: "one", base_price_tzs: 2000 },
  { id: "two", base_price_tzs: 3000 },
];
it("applies a single discount to all documents", () => {
  expect(bulkQuote([a, { ...a, class_id: "2" }], types, 20, 4)).toEqual({
    count: 4,
    subtotal: 10000,
    total: 8000,
    savings: 2000,
    duplicate: false,
  });
  expect(bulkQuote([a], types, 0).total).toBe(5000);
  expect(batchOf({})).toBeUndefined();
});
it("distinguishes school teachers but rejects duplicate assignments", () => {
  expect(bulkQuote([a, { ...a, teacher_name: " asHA " }], types, 20).duplicate).toBe(true);
  expect(bulkQuote([a, { ...a, teacher_name: "Joy" }], types, 20).duplicate).toBe(false);
});
it("suggests the original network and leaves unknown prefixes unset", () => {
  expect(detectNetwork("+255 754 000 000")).toBe("mpesa");
  expect(detectNetwork("0680000000")).toBe("airtel");
  expect(detectNetwork("255710000000")).toBe("mixx");
  expect(detectNetwork("0620000000")).toBe("halopesa");
  expect(detectNetwork("0730000000")).toBe("");
  expect(
    lipaInstructions([{ name: "demo", ussd: "*1#", steps: [] }]).some((m) => m.name === "demo"),
  ).toBe(false);
});

import { matchesLevel, subjectPair } from "@/lib/bulk-selection";
it("selects O-Level general subjects and leaves occupations optional", () => {
  const form = { id: "1", level: "O-Level", name: "Form One" };
  const pair = (name: string) => subjectPair(form, { id: name, name });
  expect(pair("English Language")?.core).toBe(true);
  expect(pair("Physics")?.preset).toBe(true);
  expect(pair("Acting")?.preset).toBe(false);
  expect(pair("Computer Application")?.preset).toBe(false);
  expect(pair("Additional Mathematics")?.preset).toBe(false);
  expect(
    subjectPair({ ...form, name: "Form Four" }, { id: "2", name: "Additional Mathematics" })
      ?.preset,
  ).toBe(true);
});
it("separates primary media and selects the appropriate curriculum", () => {
  const grade = { id: "s", name: "Standard Three", level: "Primary" };
  expect(matchesLevel(grade, "Primary", "en")).toBe(true);
  expect(matchesLevel(grade, "O-Level", "en")).toBe(false);
  expect(matchesLevel(grade, "Primary", "sw")).toBe(false);
  expect(subjectPair(grade, { id: "math", name: "Mathematics" })?.preset).toBe(true);
  expect(
    subjectPair({ ...grade, name: "Darasa la Tatu" }, { id: "math", name: "Hisabati" })?.preset,
  ).toBe(true);
  expect(
    subjectPair({ ...grade, name: "Form Five", level: "A-Level" }, { id: "p", name: "Physics" })
      ?.preset,
  ).toBe(true);
});

it("charges full price up to the admin minimum and applies the discount to all qualifying documents", () => {
  const rows = Array.from({ length: 6 }, (_, i) => ({ ...a, class_id: String(i) }));
  for (const n of [2, 3, 4, 5, 6]) {
    const q = bulkQuote(rows.slice(0, n), types.slice(0, 1), 25, 5);
    expect(q.total).toBe(n * (n < 5 ? 2000 : 1500));
  }
  expect(bulkQuote(rows.slice(0, 3), types, 25, 7).total).toBe(15000);
  expect(bulkQuote(rows.slice(0, 3), types, 25, 6).total).toBe(11250);
});
it("recognises new local and international mobile prefixes", () => {
  expect(detectNetwork("0661234567")).toBe("airtel");
  expect(detectNetwork("+255 60 123 4567")).toBe("airtel");
  expect(detectNetwork("0701234567")).toBe("mixx");
});
