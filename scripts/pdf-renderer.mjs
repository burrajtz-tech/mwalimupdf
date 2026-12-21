// Optional private host for non-DOM runtimes. Run the Node build with Chromium
// installed, behind authenticated HTTPS on a private origin. No database keys.
import { timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { renderPrivatePreview } from "../dist/server/server.js";

const key = process.env.PDF_RENDERER_SECRET;
if (!key || key.length < 32) throw new Error("Set a strong PDF_RENDERER_SECRET.");
const expected = Buffer.from("Bearer " + key);
let jobs = 0;
createServer({ requestTimeout: 15000 }, async (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  const token = Buffer.from(request.headers.authorization || "");
  if (
    request.url !== "/internal/preview" ||
    request.method !== "POST" ||
    token.length !== expected.length ||
    !timingSafeEqual(token, expected)
  ) {
    return response.writeHead(404).end();
  }
  if (jobs >= 2) return response.writeHead(503).end();
  jobs++;
  try {
    let size = 0;
    const chunks = [];
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 24 * 1024 * 1024) return response.writeHead(413).end();
      chunks.push(chunk);
    }
    const props = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    const result = await renderPrivatePreview(props);
    response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(result));
  } catch {
    response.writeHead(503).end();
  } finally {
    jobs--;
  }
}).listen(Number(process.env.PORT || 3100), process.env.HOST || "127.0.0.1");
