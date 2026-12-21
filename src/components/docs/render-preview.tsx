import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { DocumentView } from "./DocumentView";
import { previewPdfPages } from "../../lib/pdf-export";
import type { PreviewInput } from "../../lib/preview-pages.server";

// Runs only in the trusted renderer. The browser visiting the site receives
// neither this entry point nor the private measurement table.
async function render() {
  const response = await fetch("./input", { cache: "no-store" });
  if (!response.ok) throw new Error("Preview unavailable");
  const props: PreviewInput = await response.json();
  const host = document.getElementById("document")!;
  const root = createRoot(host);
  try {
    await document.fonts.ready;
    flushSync(() => root.render(<DocumentView {...props} locked />));
    await document.fonts.ready;
    const total = Number(
      host.querySelector("[data-total-pages]")?.getAttribute("data-total-pages"),
    );
    const pages = await previewPdfPages(host);
    return { pages, total };
  } finally {
    root.unmount();
  }
}

void render()
  .catch(() => null)
  .then((result) => fetch("./result", { method: "POST", body: JSON.stringify(result) }));
