import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import script from "virtual:preview-renderer";
import css from "@/styles.css?inline";
import { checkedPreview, type PreviewInput } from "./preview-pages.server";

let active = 0;

// html2canvas requires a real layout engine. Each job runs the shared PDF
// generator in a disposable, sandboxed Chromium profile. No public preview
// route can serve the input, the page DOM or a clean raster.
export async function renderPreview(props: PreviewInput) {
  if (active >= 2) throw new Error("Preview busy. Try again shortly.");
  const chrome =
    process.env["CHROMIUM_PATH"] ||
    ["/usr/bin/chromium", "/usr/bin/google-chrome", "/usr/bin/chromium-browser"].find(existsSync);
  if (!chrome) throw new Error("Configure CHROMIUM_PATH for PDF rendering.");
  active++;
  try {
    return await renderOnce(props, chrome);
  } finally {
    active--;
  }
}

async function renderOnce(props: PreviewInput, chrome: string) {
  const path = "/" + randomBytes(32).toString("hex") + "/";
  const profile = await mkdtemp(join(tmpdir(), "mwalimu-pdf-"));
  const server = createServer();
  let child: ReturnType<typeof spawn> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Renderer unavailable");
    const host = "127.0.0.1:" + address.port;
    const origin = "http://" + host;
    const value = await new Promise<unknown>((resolve, reject) => {
      const fail = () => reject(new Error("PDF preview generation failed."));
      timer = setTimeout(fail, 45000);
      server.on("error", fail);
      server.on("request", (req, res) => {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Referrer-Policy", "same-origin");
        res.setHeader("X-Content-Type-Options", "nosniff");
        if (req.headers.host !== host || !req.url || !req.url.startsWith(path))
          return res.writeHead(404).end();
        const file = req.url.slice(path.length);
        if (file === "result" && req.method === "POST" && req.headers.origin === origin) {
          const chunks: Buffer[] = [];
          let size = 0;
          req.on("error", fail);
          req.on("data", (chunk: Buffer) => {
            size += chunk.length;
            if (size > 17_000_000) {
              req.destroy();
              fail();
            } else chunks.push(chunk);
          });
          req.on("end", () => {
            res.writeHead(204).end();
            try {
              resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
            } catch {
              fail();
            }
          });
          return;
        }
        if (req.method !== "GET") return res.writeHead(405).end();
        const send = (type: string, body: string) =>
          res.writeHead(200, { "Content-Type": type + "; charset=utf-8" }).end(body);
        if (file === "input") return send("application/json", JSON.stringify(props));
        if (file === "renderer.js") return send("text/javascript", script);
        if (file === "styles.css") return send("text/css", css);
        if (file !== "") return res.writeHead(404).end();
        res.setHeader(
          "Content-Security-Policy",
          "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'self'; frame-src 'self' about:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        );
        return send(
          "text/html",
          '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="./styles.css"></head><body><div id="document"></div><script src="./renderer.js"></script></body></html>',
        );
      });
      child = spawn(
        chrome,
        [
          "--headless",
          "--no-first-run",
          "--no-default-browser-check",
          "--disable-background-networking",
          "--disable-extensions",
          "--disable-sync",
          "--disable-dev-shm-usage",
          "--window-size=1250,1250",
          "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
          "--user-data-dir=" + profile,
          origin + path,
        ],
        {
          stdio: "ignore",
          env: { PATH: process.env["PATH"] ?? "", HOME: profile, LANG: "en_US.UTF-8" },
        },
      );
      child.once("error", fail);
      child.once("exit", fail);
    });
    return checkedPreview(value);
  } finally {
    clearTimeout(timer);
    server.close();
    server.closeAllConnections();
    if (child?.pid && child.exitCode === null && child.signalCode === null) {
      const done = once(child, "exit").catch(() => {});
      child.kill("SIGTERM");
      const force = setTimeout(() => child?.kill("SIGKILL"), 1500);
      await done;
      clearTimeout(force);
    }
    await rm(profile, { force: true, recursive: true, maxRetries: 3 });
  }
}
