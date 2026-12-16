import { generateResponse } from "@lovable.dev/ai-gateway";
import type { ImportRow } from "./content-import";

const rowSchema = {
  type: "object",
  properties: {
    main_competence: { type: "string" },
    specific_competence: { type: "string" },
    main_activity: { type: "string" },
    specific_activities: { type: "array", items: { type: "string" } },
    periods: { type: "integer" },
    reference: { type: "string" },
    methods: { type: "string" },
    resources: { type: "string" },
    assessment: { type: "string" },
  },
  required: [
    "main_competence",
    "specific_competence",
    "main_activity",
    "specific_activities",
    "periods",
    "reference",
    "methods",
    "resources",
    "assessment",
  ],
  additionalProperties: false,
} as const;

/** Draft one year's competence-based syllabus content for a subject and class (Tanzania, TIE). */
export async function draftSyllabus(
  subject: string,
  className: string,
  level: string,
  periodsPerWeek: number,
): Promise<ImportRow[]> {
  const total = periodsPerWeek * 34;
  const res = await generateResponse({
    model: "openai/gpt-6-astra",
    instructions:
      "You are an experienced Tanzanian secondary school teacher and curriculum expert. You write scheme-of-work content that follows the current Tanzania Institute of Education (TIE) competence-based syllabus for secondary education. Use the official topic names and order for the given subject and class. Language of instruction is English, except Kiswahili subject content, which must be written in Kiswahili.",
    input: `Subject: ${subject}\nClass: ${className} (${level})\nTeaching load: ${periodsPerWeek} periods of 40 minutes per week, about ${total} periods in the year.\n\nList the whole year's content in teaching order, 10 to 16 rows. Each row is one main activity (a sub-topic). Fields:\n- main_competence: numbered like "1.0 Demonstrate ..." (repeat it on each row of that competence)\n- specific_competence: numbered like "1.1 ..."\n- main_activity: the sub-topic, e.g. "(a) Describe ..."\n- specific_activities: 2-4 short learner activities\n- periods: whole number; all rows together should add up to about ${total}\n- reference: TIE textbook reference, e.g. "T.I.E (2021) ${subject} for ${level === "Primary" ? "Primary" : "Secondary"} Schools ${className}"\n- methods, resources, assessment: short phrases as used in Tanzanian schemes of work.`,
    text: {
      format: {
        type: "json_schema",
        name: "syllabus",
        strict: true,
        schema: {
          type: "object",
          properties: { rows: { type: "array", items: rowSchema } },
          required: ["rows"],
          additionalProperties: false,
        },
      },
    },
  });
  let text = "";
  for (const item of res.output ?? []) {
    if (item.type === "message")
      for (const c of item.content) if (c.type === "output_text") text += c.text;
  }
  const parsed = JSON.parse(text) as { rows: Omit<ImportRow, "sequence_order">[] };
  return parsed.rows
    .filter((r) => r.main_activity.trim())
    .map((r, i) => ({
      ...r,
      periods: Math.max(1, Math.round(r.periods) || 4),
      sequence_order: i + 1,
    }));
}
