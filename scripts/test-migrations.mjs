// Validate the same ordered SQL files used for a new hosted database, without
// the offline demo fixtures or any external connection.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createBackend } from "tinbase";

const dir = "drizzle/migrations";
const files = (await readdir(dir)).filter((name) => name.endsWith(".sql")).sort();
const migrations = await Promise.all(
  files.map(async (file) => ({
    name: file.slice(0, -4),
    sql: await readFile(join(dir, file), "utf8"),
  })),
);
const tmp = await mkdtemp(join(tmpdir(), "mwalimu-migrations-"));
try {
  const backend = await createBackend({
    host: "127.0.0.1",
    siteUrl: "https://test.invalid",
    apiExternalUrl: "https://test.invalid",
    jwtSecret: randomBytes(32).toString("hex"),
    vaultKey: randomBytes(32).toString("hex"),
    dataDir: join(tmp, "postgres"),
    migrations,
  });
  try {
    const {
      rows: [counts],
    } = await backend.db.query(`
      select (select count(*)::int from public.document_categories) as categories,
      (select count(*)::int from public.classes) as grades,
      (select count(*)::int from public.subjects) as subjects,
      (select count(*)::int from public.content_items) as samples,
      (select count(*)::int from public.document_orders) as orders,
      (select count(*)::int from pg_tables where schemaname = 'public'
        and tablename in ('document_orders','content_items','app_settings','user_roles') and rowsecurity) as protected_tables
    `);
    assert.equal(counts.categories, 3);
    assert.equal(counts.grades, 20);
    assert.ok(counts.subjects >= 100);
    const {
      rows: [english],
    } = await backend.db.query(`
      select count(*)::int as assignments, count(p.id)::int as configured
      from public.classes c join public.subjects s on c.id = any(s.registered_class_ids)
      left join public.period_configs p on p.class_id=c.id and p.subject_id=s.id
      where c.level='Primary' and c.name like 'Standard %'
    `);
    assert.deepEqual(english, { assignments: 69, configured: 58 });
    assert.equal(counts.orders, 0);
    assert.equal(counts.protected_tables, 4);
    console.log(files.length, "migrations passed against an empty local database.", counts);
  } finally {
    await backend.close();
  }
} finally {
  await rm(tmp, { recursive: true, force: true });
}
