// Run the actual built SSR worker. All outbound requests end at the synthetic
// Supabase implementation below, including when testing a production build.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { toJSONAsync } from "seroval";

const root = path.resolve("dist/server");
const config = JSON.parse(await readFile(path.join(root, "wrangler.json"), "utf8"));
const assets = path.resolve(root, config.assets.directory);
const secret = randomUUID();
const rendererSecret = randomUUID();
const token = randomUUID();
const base = "https://test.invalid";
const marker = "private-lesson-fixture";
let status = "paid";
const category = {
  slug: "scheme-of-work",
  id: "scheme",
  name_en: "Test scheme",
  name_sw: "Mfano",
  base_price_tzs: 12000,
  layout: "scheme_of_work",
  is_active: true,
};
const fixtures = {
  document_categories: [category],
  subjects: [{ id: "subject", name: "Geography" }],
  classes: [{ id: "grade", name: "Form One", level: "O-Level" }],
  period_configs: [{ periods_per_week: 4, period_minutes: 40 }],
  calendar_terms: [
    {
      name: "Term 1",
      period_type: "teaching",
      start_date: "2026-01-12",
      end_date: "2026-05-29",
      year: 2026,
    },
  ],
  content_items: Array.from({ length: 16 }, (_, i) => ({
    id: String(i),
    main_competence: "Test",
    specific_competence: "Study maps",
    main_activity: "Topic " + i,
    specific_activities: [marker + " " + i],
    periods: 4,
    reference: "Book",
    methods: "Discuss",
    resources: "Maps",
    assessment: "Quiz",
    sequence_order: i + 1,
    language: "en",
    document_data: {},
  })),
  announcements: [],
};
const requests = new Set();
let incorrectAccess = false;
const worker = new Miniflare(
  convertV4MiniflareOptions({
    cf: false,
    verbose: false,
    compatibilityDate: config.compatibility_date,
    compatibilityFlags: config.compatibility_flags,
    modulesRoot: root,
    modules: [
      config.main,
      ...(await readdir(path.join(root, "assets")))
        .filter((name) => name.endsWith(".js"))
        .map((name) => "assets/" + name),
    ].map((name) => ({ type: "ESModule", path: path.resolve(root, name) })),
    bindings: {
      SUPABASE_SERVICE_ROLE_KEY: secret,
      PDF_RENDERER_URL: "https://renderer.invalid",
      PDF_RENDERER_SECRET: rendererSecret,
    },
    assets: {
      directory: assets,
      routerConfig: { has_user_worker: true, invoke_user_worker_ahead_of_assets: false },
    },
    outboundService: async (request) => {
      const url = new URL(request.url);
      if (url.href === "https://renderer.invalid/internal/preview") {
        assert.equal(request.headers.get("authorization"), "Bearer " + rendererSecret);
        assert.equal(request.method, "POST");
        assert.ok((await request.text()).includes(marker));
        requests.add("renderer");
        const page = "data:image/jpeg;base64,/9j/2Q==";
        return Response.json({ total: 4, pages: [page, page] });
      }
      const table = url.pathname.split("/").at(-1);
      const admin = request.headers.get("apikey") === secret;
      requests.add(table);
      if (
        !url.pathname.startsWith("/rest/v1/") ||
        !request.headers.has("apikey") ||
        (["document_orders", "content_items"].includes(table) && !admin) ||
        (table === "announcements" && admin)
      ) {
        incorrectAccess = true;
        return new Response(null, { status: 403 });
      }
      let data = fixtures[table];
      if (table === "document_orders") {
        data =
          url.searchParams.get("recovery_token") === "eq." + token &&
          url.searchParams.get("reference") === "eq.MD-TEST"
            ? [
                {
                  id: "order",
                  reference: "MD-TEST",
                  category_id: "scheme",
                  class_id: "grade",
                  subject_id: "subject",
                  year: 2026,
                  teacher_name: "Test Teacher",
                  school_name: "Example",
                  options: {},
                  arrangement: [],
                  status,
                  paid_at: status === "paid" ? "2026-01-01T00:00:00Z" : null,
                  provider: "mpesa",
                },
              ]
            : [];
      }
      if (!data) throw new Error("Unexpected request in Worker smoke test");
      return Response.json(
        request.headers.get("accept")?.includes("vnd.pgrst.object") ? data[0] : data,
      );
    },
  }),
);

try {
  async function read(route, init) {
    const response = await worker.dispatchFetch(base + route, { redirect: "manual", ...init });
    const body = await response.text();
    assert.ok(!body.includes(rendererSecret));
    assert.ok(!body.includes(secret), "A runtime-only credential appeared in a response");
    return { code: response.status, headers: response.headers, body };
  }
  const home = await read("/");
  assert.equal(home.code, 200);
  assert.match(home.headers.get("cache-control"), /no-store/);
  assert.equal(home.headers.get("referrer-policy"), "no-referrer");
  assert.ok(home.body.includes("MwalimuPDF") && home.body.includes("Test scheme"));
  assert.ok(requests.has("announcements"));
  assert.equal((await read("/local/rest/v1/subjects")).code, 404);
  assert.equal((await read("/mark.svg")).code, 200);
  assert.equal((await read("/missing-page")).code, 404);
  const unavailable = await read("/document/MD-TEST?token=unavailable-token");
  assert.equal(unavailable.code, 404);
  assert.ok(!requests.has("content_items"));
  const manifest = (await readdir(path.join(root, "assets"))).find((name) =>
    name.includes("server-fn-resolver"),
  );
  const handlers = await readFile(path.join(root, "assets", manifest), "utf8");
  const id = handlers.match(
    /["']?([a-f0-9]{64})["']?:\{functionName:[`'"]getDocument_createServerFn_handler/,
  );
  assert.ok(id, "Missing document server function");
  const getDocument = async () =>
    read("/_serverFn/" + id[1], {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-tsr-serverFn": "true",
        origin: base,
        "sec-fetch-site": "same-origin",
      },
      body: JSON.stringify(
        await toJSONAsync({ data: { reference: "MD-TEST", token }, context: {} }),
      ),
    });
  const paid = await getDocument();
  assert.equal(paid.code, 200);
  assert.ok(
    paid.body.includes(marker) && paid.body.includes("full"),
    "Paid fixture was not rendered",
  );
  assert.ok(!requests.has("renderer"));
  {
    status = "pending";
    const locked = await getDocument();
    assert.equal(locked.code, 200);
    assert.ok(requests.has("renderer"));
    assert.equal((locked.body.match(/data:image\/jpeg;base64,/g) ?? []).length, 2);
    assert.ok(!locked.body.includes(marker));
    assert.ok(!locked.body.includes("data:application/pdf"));
  }
  assert.ok(!incorrectAccess);
  console.log("Worker passed SSR, static asset, privacy, access and paid document checks.");
} finally {
  await worker.dispose();
}
