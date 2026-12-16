import app from "./server";

// The Cloudflare entry is deliberately separate from the local Node listener.
// Never cache personalised HTML, order links or server function results at the edge.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const path = new URL(request.url).pathname;
    if (path === "/local" || path.startsWith("/local/")) return new Response(null, { status: 404 });
    const result = await app.fetch(request, env, ctx);
    const headers = new Headers(result.headers);
    headers.set("Cache-Control", "private, no-store");
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set(
      "Content-Security-Policy",
      "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
    );
    return new Response(result.body, {
      status: result.status,
      statusText: result.statusText,
      headers,
    });
  },
};
