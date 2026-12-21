import type { ComponentProps } from "react";
import type { DocumentView } from "@/components/docs/DocumentView";
import { PREVIEW_CONTENT_PAGES } from "./document-preview";
import { z } from "zod";

export type PreviewInput = Omit<ComponentProps<typeof DocumentView>, "locked">;

// Fail closed on missing pages or any unexpected payload. In particular, never
// forward renderer HTML, a PDF, raw document props or its error response.
const output = z
  .object({
    total: z.number().int().positive(),
    pages: z
      .array(
        z
          .string()
          .max(8_000_000)
          .regex(/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/),
      )
      .min(1)
      .max(PREVIEW_CONTENT_PAGES),
  })
  .strict();
export function checkedPreview(value: unknown) {
  const result = output.safeParse(value);
  if (
    !result.success ||
    result.data.pages.length !== Math.min(PREVIEW_CONTENT_PAGES, result.data.total)
  )
    throw new Error("Invalid preview output");
  return result.data;
}
