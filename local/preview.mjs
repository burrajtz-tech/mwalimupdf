// Only loaded by the standalone preview. Never connects to the original database.
import { randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, writeFile, appendFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { parseWeeklyWorkbook } from "../src/lib/weekly-workbook.ts";
import { createBackend } from "tinbase";

const data = resolve(process.env.PREVIEW_DATA_DIR || ".data");
async function secret(name) {
  const path = join(data, name);
  try {
    await writeFile(path, randomBytes(32).toString("hex"), { flag: "wx", mode: 0o600 });
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
  }
  return readFile(path, "utf8");
}

async function loadMigrations() {
  const dir = "drizzle/migrations";
  const files = (await readdir(dir)).filter((file) => file.endsWith(".sql")).sort();
  return Promise.all(
    files.map(async (file) => ({
      name: file.slice(0, -4),
      sql: await readFile(join(dir, file), "utf8"),
    })),
  );
}

async function examples() {
  const fixture = JSON.parse(
    await readFile("src/test/fixtures/physics-weekly-sample.json", "utf8"),
  );
  const classes = ["One", "Two", "Three", "Four"].map((n) => ({
    id: "Form " + n,
    name: "Form " + n,
  }));
  const workbook = parseWeeklyWorkbook(fixture, "Physics", classes);
  if (workbook.errors.length) throw new Error(workbook.errors.join(", "));
  const template = await readFile("local/examples.sql", "utf8");
  return template.replace(
    "__PHYSICS__",
    () => "'" + JSON.stringify(workbook.classes).replaceAll("'", "''") + "'",
  );
}

const publicRoutes =
  /^\/(?:rest\/v1\/(?:document_categories|subjects|classes|content_items|calendar_terms|period_configs|document_orders|user_roles|app_settings|announcements|audit_logs|rpc\/publish_subject_workbook)|auth\/v1\/(?:signup|token|user|logout|verify))$/;
export async function startPreview(port, host, prepareReview) {
  await mkdir(data, { recursive: true, mode: 0o700 });
  const siteUrl = process.env.PREVIEW_ORIGIN || "http://localhost:" + port;
  const migrations = await loadMigrations();
  const backend = await createBackend({
    host,
    siteUrl,
    apiExternalUrl: siteUrl + "/local",
    jwtSecret: await secret("jwt"),
    vaultKey: await secret("vault"),
    dataDir: join(data, "postgres"),
    authSettings: { anonymousUsers: false, autoconfirm: true, minPasswordLength: 8 },
    migrations: migrations.filter((m) => m.name < "0008"),
    seedSql: await examples(),
    mailer: {
      async send(message) {
        await appendFile(join(data, "mailbox.txt"), message.to + "\n" + message.text + "\n\n", {
          mode: 0o600,
        });
      },
    },
  });
  // Original local examples create primary classes and set demo availability.
  // Run the catalog once, after those examples, including on existing installations.
  const updates = migrations.filter((m) => m.name >= "0008");
  for (const migration of updates) {
    if (migration.name === "0009_announcements") {
      migration.sql += await readFile("local/calendar-news.sql", "utf8");
    }
    if (migration.name === "0008_tanzania_subjects") {
      migration.sql += await readFile("local/early-numeracy.sql", "utf8");
    }
  }
  await backend.migrate(updates);
  if (prepareReview) await prepareReview(backend.db);
  if (process.env.PREVIEW_ADMIN_EMAIL) {
    const result = await backend.db.query(
      "insert into public.user_roles (user_id, role) select id, 'admin' from auth.users where lower(email)=lower($1) on conflict do nothing returning user_id",
      [process.env.PREVIEW_ADMIN_EMAIL],
    );
    if (result.rows.length) console.info("Local administrator enabled.");
  }
  process.env.SUPABASE_URL = "http://127.0.0.1:" + port + "/local";
  process.env.SUPABASE_PUBLISHABLE_KEY = backend.anonKey;
  process.env.SUPABASE_SERVICE_ROLE_KEY = backend.serviceRoleKey;

  return {
    close: () => backend.close(),
    async fetch(request) {
      const url = new URL(request.url);
      url.pathname = url.pathname.slice("/local".length);
      const headers = new Headers(request.headers);
      // Only the app's REST and account paths are available, never a database console or inbox.
      if (!publicRoutes.test(url.pathname) && headers.get("apikey") !== backend.serviceRoleKey)
        return new Response(null, { status: 404 });
      if (headers.get("apikey") === "sb_publishable_mwalimu_preview") {
        headers.set("apikey", backend.anonKey);
        if (!headers.has("authorization"))
          headers.set("authorization", "Bearer " + backend.anonKey);
      }
      const req = new Request(url, {
        method: request.method,
        headers,
        body: request.body,
        duplex: "half",
      });
      return backend.fetch(req);
    },
  };
}
