import { env } from "cloudflare:workers";
import { launch } from "@cloudflare/playwright";
import { capturePreview, type PreviewInput, previewContext } from "./preview-pages.server";

// Worker requests cannot share a browser connection or a node:fs executable.
export async function renderPreview(props: PreviewInput) {
  if (!env.BROWSER) {
    console.warn("Missing Cloudflare BROWSER binding.");
    throw new Error("Browser unavailable");
  }
  const browser = await launch(env.BROWSER);
  try {
    const context = await browser.newContext(previewContext);
    try {
      return await capturePreview(await context.newPage(), props);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
}
