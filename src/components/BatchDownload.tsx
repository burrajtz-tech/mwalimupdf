import { type Batch } from "@/lib/bulk";
import { getDocument } from "@/lib/orders.functions";
import { documentFileName } from "@/lib/doc-name";
import { DocumentView } from "./docs/DocumentView";
import { exportPagesToWord } from "@/lib/docx-export";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

export async function downloadBatch(
  batch: Batch,
  reference: string,
  token: string,
  report: (percent: number, stage: string) => void,
) {
  const { zipSync } = await import("fflate");
  const files: Record<string, Uint8Array> = {};
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-20000px;top:0;width:1300px;pointer-events:none";
  host.setAttribute("aria-hidden", "true");
  document.body.appendChild(host);
  try {
    await document.fonts.ready;
    for (let index = 0; index < batch.items.length; index++) {
      const label = "Document " + (index + 1) + " of " + batch.items.length;
      report(Math.floor((98 * index) / batch.items.length), label);
      const doc = await getDocument({ data: { reference, token, index } });
      if (doc.kind !== "full") throw new Error("Payment required");
      const root = createRoot(host);
      try {
        flushSync(() => root.render(<DocumentView {...doc.props} locked={false} />));
        const { layout, header } = doc.props;
        const name = documentFileName(
          layout.replaceAll("_", " "),
          header.subject,
          header.klass,
          header.teacher,
        ).replace(/\.pdf$/i, ".docx");
        const blob = await exportPagesToWord(
          host,
          name,
          (pct) => report(Math.floor((98 * (index + pct / 100)) / batch.items.length), label),
          true,
        );
        if (!blob) throw new Error("Document unavailable");
        files[String(index + 1).padStart(3, "0") + " " + name] = new Uint8Array(
          await blob.arrayBuffer(),
        );
      } finally {
        root.unmount();
      }
    }
    report(99, "Packing Word documents");
    const url = URL.createObjectURL(
      new Blob([new Uint8Array(zipSync(files, { level: 0 }))], { type: "application/zip" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = reference + ".zip";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    report(100, "Ready");
  } finally {
    host.remove();
  }
}
