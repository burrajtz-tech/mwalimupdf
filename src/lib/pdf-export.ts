import { PREVIEW_CONTENT_PAGES } from "./document-preview";

export type ExportProgress = (percent: number, stage: string) => void;

// Burn the mark into the pixels BEFORE the only JPEG encoding. No PDF layer,
// CSS element or separate clean image is included in the displayed result.
function stamp(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx || !canvas.width || !canvas.height) throw new Error("Cannot watermark page");
  const { width, height } = canvas;
  ctx.save();
  ctx.resetTransform();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(-Math.atan2(height, width));
  ctx.font = "900 100px Arial, sans-serif";
  const lines = [
    "pay to unlock more pages,",
    "pay to download,",
    "pay to remove watermark,",
    "mwalimupdf",
  ];
  const widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
  const size = (100 * Math.hypot(width, height) * 0.68) / widest;
  ctx.font = "900 " + size + "px Arial, sans-serif";
  ctx.globalAlpha = 0.4;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#0000ff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * size * 1.1));
  ctx.restore();
}

// Both modes use the same page pixels, encoding, A4 sizing and jsPDF path.
// Only paid exports create a downloadable PDF.
async function generatePdf(root: HTMLElement, preview: boolean, progress?: ExportProgress) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);
  const pages = Array.from(root.querySelectorAll<HTMLElement>(".doc-page"));
  if (!pages.length || !!root.querySelector(".print-locked") !== preview)
    throw new Error("Nothing to export");
  if (
    preview &&
    (pages.length > PREVIEW_CONTENT_PAGES ||
      pages.some((p) => !p.hasAttribute("data-preview-interior")))
  )
    throw new Error("Unexpected preview page");
  const images: string[] = [];
  let pdf: InstanceType<typeof jsPDF> | null = null;
  let rendered = 0;
  progress?.(5, "Rendering pages");
  await document.fonts.ready;
  for (const page of pages) {
    const landscape = page.dataset["orientation"] === "landscape";
    const canvas = await html2canvas(page, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
    if (preview) stamp(canvas);
    const img = canvas.toDataURL("image/jpeg", 0.92);
    if (preview) {
      images.push(img);
      canvas.width = canvas.height = 0;
      continue;
    }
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
  return { pdf, images };
}

export async function previewPdfPages(root: HTMLElement) {
  const { images } = await generatePdf(root, true);
  return images;
}

export async function exportPagesToPdf(
  root: HTMLElement,
  filename: string,
  progress?: ExportProgress,
) {
  const { pdf } = await generatePdf(root, false, progress);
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
