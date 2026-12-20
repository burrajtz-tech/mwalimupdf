// Browser-only editable Word export: uses the same rendered, unlocked pages as PDF.
import type { ExportProgress } from "./pdf-export";

export async function exportPagesToWord(
  root: HTMLElement,
  filename: string,
  progress?: ExportProgress,
  returnBlob = false,
) {
  const d = await import("docx");
  const pages = Array.from(root.querySelectorAll<HTMLElement>(".doc-page"));
  if (!pages.length || root.querySelector(".print-locked"))
    throw new Error("Document is locked or empty");
  const paragraphs = (el: Element, size: number): InstanceType<typeof d.Paragraph>[] => {
    const text = (el as HTMLElement).innerText || el.textContent || "";
    return text.split("\n").map(
      (line) =>
        new d.Paragraph({
          spacing: {
            before: 0,
            after: 0,
            line: Math.round(size * 11.5),
            lineRule: d.LineRuleType.EXACT,
          },
          children: [
            new d.TextRun({
              text: line,
              font: "Times New Roman",
              size,
              bold: el.tagName === "TH" || getComputedStyle(el).fontWeight === "700",
            }),
          ],
        }),
    );
  };
  const prepare = (page: HTMLElement, index: number) => {
    const landscape = page.dataset["orientation"] === "landscape";
    const pageWidth = landscape ? 16838 : 11906;
    const margin = landscape ? 680 : 567;
    const contentWidth = pageWidth - margin * 2;
    const children: (InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>)[] = [];
    const walk = (node: Element) => {
      if (node.getAttribute("aria-hidden") === "true" || node.classList.contains("no-print"))
        return;
      if (node.hasAttribute("data-running-header") || node.hasAttribute("data-running-footer"))
        return;
      if (node.tagName === "TABLE") {
        const trs = Array.from(node.querySelectorAll("tr"));
        const tableWidth = node.getBoundingClientRect().width || 1;
        children.push(
          new d.Table({
            width: { size: 100, type: d.WidthType.PERCENTAGE },
            layout: d.TableLayoutType.FIXED,
            rows: trs.map(
              (tr) =>
                new d.TableRow({
                  tableHeader: tr.parentElement?.tagName === "THEAD",
                  cantSplit: true,
                  children: Array.from(tr.children).map((cell) => {
                    const span = Number(cell.getAttribute("colspan") || 1);
                    return new d.TableCell({
                      columnSpan: span,
                      width: {
                        size: Math.round(
                          (cell.getBoundingClientRect().width / tableWidth) * contentWidth,
                        ),
                        type: d.WidthType.DXA,
                      },
                      margins: landscape
                        ? { top: 24, bottom: 24, left: 35, right: 35 }
                        : { top: 45, bottom: 45, left: 55, right: 55 },
                      children: paragraphs(
                        cell,
                        Math.max(12, Math.round(parseFloat(getComputedStyle(cell).fontSize) * 1.5)),
                      ),
                    });
                  }),
                }),
            ),
          }),
        );
        children.push(
          new d.Paragraph({
            spacing: {
              before: 0,
              after: 0,
              line: landscape ? 30 : 120,
              lineRule: d.LineRuleType.EXACT,
            },
            children: [],
          }),
        );
        return;
      }
      if (
        node.tagName === "P" ||
        (!node.querySelector("p,table,div") && node.textContent?.trim())
      ) {
        const css = getComputedStyle(node);
        children.push(
          new d.Paragraph({
            alignment: css.textAlign === "center" ? d.AlignmentType.CENTER : d.AlignmentType.LEFT,
            spacing: {
              before: Math.round(parseFloat(css.marginTop || "0") * 15),
              after: Math.round(parseFloat(css.marginBottom || "0") * 15) + 50,
            },
            children: [
              new d.TextRun({
                text: (node as HTMLElement).innerText || node.textContent || "",
                font: "Times New Roman",
                size: Math.max(12, Math.round(parseFloat(css.fontSize) * 1.5)),
                bold: css.fontWeight === "700",
              }),
            ],
          }),
        );
        return;
      }
      Array.from(node.children).forEach(walk);
    };
    Array.from(page.children).forEach(walk);
    const running = page.querySelector("[data-running-header]");
    const headerText = Array.from(running?.children ?? []).map((el) => el.textContent || "");
    progress?.(
      Math.round(10 + ((index + 1) / pages.length) * 65),
      `Preparing page ${index + 1} of ${pages.length}`,
    );
    return {
      properties: {
        type: d.SectionType.NEXT_PAGE,
        page: {
          size: {
            width: 11906,
            height: 16838,
            orientation: landscape ? d.PageOrientation.LANDSCAPE : d.PageOrientation.PORTRAIT,
          },
          margin: {
            top: margin,
            bottom: margin,
            left: margin,
            right: margin,
            header: 200,
            footer: 200,
          },
        },
      },
      ...(running
        ? {
            headers: {
              default: new d.Header({
                children: [
                  new d.Paragraph({
                    tabStops: [{ type: d.TabStopType.RIGHT, position: contentWidth }],
                    children: [
                      new d.TextRun({
                        text: `${headerText[0] ?? ""}\t${headerText[1] ?? ""}`,
                        bold: true,
                        font: "Times New Roman",
                        size: 16,
                      }),
                    ],
                  }),
                ],
              }),
            },
          }
        : {}),
      children,
    };
  };
  const sections = [];
  let last = performance.now();
  for (const [i, page] of pages.entries()) {
    sections.push(prepare(page, i));
    if (performance.now() - last > 32) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      last = performance.now();
    }
  }
  progress?.(85, "Packing Word document");
  const blob = await d.Packer.toBlob(new d.Document({ sections }));
  if (returnBlob) return blob;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.replace(/\.pdf$/i, ".docx");
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  progress?.(100, "Ready");
  return blob;
}
