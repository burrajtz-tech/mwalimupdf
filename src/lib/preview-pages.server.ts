import script from "virtual:preview-renderer";
import css from "@/styles.css?inline";
import watermark from "@fontsource-variable/fraunces/files/fraunces-latin-standard-normal.woff2?inline";
import { PREVIEW_CONTENT_PAGES } from "./document-preview";

export type PreviewInput = Parameters<Window["renderPreview"]>[0];
export const previewContext = {
  offline: true,
  serviceWorkers: "block",
  viewport: { width: 1250, height: 1250 },
  deviceScaleFactor: 1.35,
} as const;

type PreviewPage = import("playwright-core").Page | import("@cloudflare/playwright").Page;

export async function capturePreview(page: PreviewPage, props: PreviewInput) {
  page.setDefaultTimeout(12_000);
  await page.route("**/*", (route) => route.abort());
  await page.setContent(
    '<!doctype html><html><head><meta charset="utf-8"></head><body><div id="document"></div></body></html>',
  );
  await page.addStyleTag({
    content:
      css +
      `
        @font-face {font-family: PrivateWatermark; src:url("${watermark}"); font-weight: 100 900}
        .doc-page .font-display { font-family: PrivateWatermark, serif; }
        .doc-page { box-shadow:none !important; }
      `,
  });
  await page.addScriptTag({ content: script });
  // The two Playwright versions have different overloads for remote handles.
  const evaluate: (
    fn: (input: PreviewInput) => Promise<void>,
    input: PreviewInput,
  ) => Promise<void> = page.evaluate.bind(page);
  await evaluate((data) => window.renderPreview(data), props);
  const nodes = page.locator(".print-locked .doc-page");
  const count = Math.min(await nodes.count(), PREVIEW_CONTENT_PAGES);
  if (count === 0) throw new Error("No pages available. Review the class and timetable.");
  const pages: string[] = [];
  for (let index = 0; index < count; index++) {
    const node = nodes.nth(index);
    if (!(await node.locator(".text-watermark").count()))
      throw new Error("Missing preview watermark.");
    const bytes = await node.screenshot({ type: "jpeg", quality: 89, animations: "disabled" });
    pages.push("data:image/jpeg;base64," + bytes.toString("base64"));
  }
  const total = Number(await page.locator("[data-total-pages]").getAttribute("data-total-pages"));
  if (!Number.isInteger(total) || total < count) throw new Error("Invalid content page count");
  return { pages, total };
}
