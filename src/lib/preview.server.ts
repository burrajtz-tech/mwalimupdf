import { existsSync } from "node:fs";
import type { Browser } from "playwright-core";
import { capturePreview, type PreviewInput, previewContext } from "./preview-pages.server";

let browser: Promise<Browser> | undefined;
let idle: ReturnType<typeof setTimeout> | undefined;
let rendering = 0;
const queue: Array<() => void> = [];

async function startBrowser() {
  const { chromium } = await import("playwright-core");
  const path =
    process.env["CHROMIUM_PATH"] ||
    ["/usr/bin/chromium", "/usr/bin/google-chrome", "/usr/bin/chromium-browser"].find(existsSync);
  const instance = await chromium.launch({
    ...(path ? { executablePath: path } : {}),
    headless: true,
    timeout: 15_000,
    // Do not pass database keys or auth secrets to the rendering process.
    env: { PATH: process.env["PATH"] ?? "", LANG: "en_US.UTF-8" },
  });
  instance.on("disconnected", () => {
    const active = browser;
    void active
      ?.then((b) => {
        if (b === instance && active === browser) browser = undefined;
      })
      .catch(() => {});
  });
  return instance;
}

export async function renderPreview(props: PreviewInput) {
  // Bound the number of simultaneous pages, and release Chromium when idle.
  if (rendering >= 2) {
    if (queue.length >= 10) throw new Error("Preview service busy. Please try again shortly.");
    await new Promise<void>((resume) => queue.push(resume));
  }
  rendering++;
  clearTimeout(idle);
  try {
    const instance = await (browser ??= startBrowser().catch((error) => {
      browser = undefined;
      throw error;
    }));
    const context = await instance.newContext(previewContext);
    try {
      return await capturePreview(await context.newPage(), props);
    } finally {
      await context.close();
    }
  } finally {
    rendering--;
    queue.shift()?.();
    if (!rendering) {
      idle = setTimeout(() => {
        const current = browser;
        browser = undefined;
        void current?.then((b) => b.close()).catch(() => {});
      }, 60_000);
      idle.unref();
    }
  }
}
