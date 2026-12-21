import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { PlannedDocument } from "./DocumentView";
import { previewPdfPages } from "../../lib/pdf-export";
import type { previewInput } from "../../lib/preview.server";

export async function renderPreview(input: ReturnType<typeof previewInput>, signal: AbortSignal) {
  await document.fonts.ready;
  signal.throwIfAborted();
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.inert = true;
  host.style.cssText = "position:fixed;left:-16000px;top:0;width:1250px;pointer-events:none";
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    flushSync(() => root.render(<PlannedDocument {...input} locked />));
    await document.fonts.ready;
    signal.throwIfAborted();
    const measured = Number(
      host.querySelector("[data-total-pages]")?.getAttribute("data-total-pages"),
    );
    const total = input.truncated ? null : (input.total ?? measured);
    const pages = await previewPdfPages(host);
    signal.throwIfAborted();
    if (!measured || !pages.length) throw new Error("Preview unavailable");
    return { kind: "images" as const, pages, total, landscape: input.layout !== "lesson_plan" };
  } finally {
    root.unmount();
    host.remove();
  }
}
