// Browser-only: call from a click handler. Renders each .doc-page to one PDF page.
export type ExportProgress = (percent: number, stage: string) => void;
export async function exportPagesToPdf(
  root: HTMLElement,
  filename: string,
  progress?: ExportProgress,
) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);
  const pages = Array.from(root.querySelectorAll<HTMLElement>(".doc-page"));
  if (!pages.length || root.querySelector(".print-locked")) throw new Error("Nothing to export");
  let pdf: InstanceType<typeof jsPDF> | null = null;
  let rendered = 0;
  progress?.(5, "Rendering pages");
  await document.fonts.ready;
  for (const page of pages) {
    const landscape = page.dataset["orientation"] === "landscape";
    const canvas = await html2canvas(page, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
    const img = canvas.toDataURL("image/jpeg", 0.92);
    const orientation = landscape ? "l" : "p";
    if (!pdf) pdf = new jsPDF({ orientation, unit: "mm", format: "a4" });
    else pdf.addPage("a4", orientation);
    const w = landscape ? 297 : 210,
      h = landscape ? 210 : 297;
    pdf.addImage(img, "JPEG", 0, 0, w, h);
    rendered++;
    progress?.(
      Math.round(5 + (rendered / pages.length) * 85),
      `Rendering page ${rendered} of ${pages.length}`,
    );
  }
  if (!pdf) throw new Error("Nothing to export");
  progress?.(95, "Packing PDF");
  const blob = pdf.output("blob");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  progress?.(100, "Ready");
}
