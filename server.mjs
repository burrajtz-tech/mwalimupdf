import { serve, getRequestListener } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";

const development = process.argv.includes("--dev");
const port = Number(process.env.PORT || 3000);
const hostname = process.env.HOST || "127.0.0.1";
const useLocal = process.env.VITE_BACKEND !== "supabase";
let preview;
if (useLocal) {
  const { startPreview } = await import("./local/preview.mjs");
  preview = await startPreview(port, hostname);
} else {
  for (const key of [
    "VITE_SUPABASE_URL",
    "VITE_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
  ]) {
    if (!process.env[key]) throw new Error("Missing configuration: " + key);
  }
  process.env.SUPABASE_URL ||= process.env.VITE_SUPABASE_URL;
  process.env.SUPABASE_PUBLISHABLE_KEY ||= process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
}

let closeServer;
if (development) {
  const { createServer } = await import("vite");
  const dev = await createServer({
    server: { port, host: hostname, strictPort: true },
    plugins: preview
      ? [
          {
            name: "local-preview",
            enforce: "pre",
            configureServer(server) {
              const api = getRequestListener(preview.fetch);
              server.middlewares.use((req, res, next) => {
                if (req.url?.startsWith("/local/")) return api(req, res);
                next();
              });
            },
          },
        ]
      : [],
  });
  await dev.listen();
  dev.printUrls();
  closeServer = () => dev.close();
} else {
  const { default: handler, previewBuild } = await import("./dist/server/server.js");
  if (previewBuild !== useLocal)
    throw new Error("Backend changed. Rebuild with npm run build first.");
  const app = new Hono();
  if (preview) app.all("/local/*", (c) => preview.fetch(c.req.raw));
  app.use("*", serveStatic({ root: "./dist/client" }));
  app.all("*", (c) => handler.fetch(c.req.raw));
  const node = serve({ fetch: app.fetch, hostname, port }, () => {
    console.log("MwalimuPDF listening on port " + port + (preview ? " (local preview)" : ""));
  });
  closeServer = () => new Promise((resolve) => node.close(resolve));
}

for (const event of ["SIGINT", "SIGTERM"]) {
  process.once(event, async () => {
    await closeServer();
    await preview?.close();
    process.exit(0);
  });
}
