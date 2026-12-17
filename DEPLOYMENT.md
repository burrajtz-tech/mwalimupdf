# Deploy MwalimuPDF on Cloudflare

## Cloudflare Pages at mwalimupdf.pages.dev

Connect the repository root on branch `main`. Select framework preset **None**, build command `npm run build:pages`, output directory `pages-release` and Node.js 24. The standard `npm run build` also selects Pages when Cloudflare sets `CF_PAGES=1`. The build produces a Pages Function in advanced mode and static assets. The root `wrangler.jsonc` configures Browser Run and Node compatibility.

Set `SUPABASE_SERVICE_ROLE_KEY` as an encrypted production secret under Settings → Variables and Secrets. Redeploy after changing it. The original project's public URL and publishable key are in `build/pages-public.json`. To change projects, override both public variables together. Verify the database migrations and allow the production site and its `/reset-password` redirect in Supabase Auth. Local preview records are excluded. The repository includes a production build for Pages projects with a blank build command. Refresh `pages-release` with `npm run build:pages` before committing app changes.

Test with `npm run build:pages` followed by `npx wrangler pages dev pages-release`. Never publish the repository root or a Node build as static files.

## Separate deployment to Workers

Use **Cloudflare Workers with Static Assets** for the TanStack Start application. The server renders pages, checks document access and handles payment submissions. A static upload of the browser files alone cannot perform those functions. Hosted Supabase supplies PostgreSQL and authentication. Cloudflare Browser Run renders watermarked previews.

## 1. Set up Workers Builds

In **Workers & Pages**, create a **Worker** and connect the GitHub repository. Select the branch containing the reviewed release. If Cloudflare starts the first build automatically before the variables are set, configure them and retry the build.

| Cloudflare setting | Value |
| --- | --- |
| Worker name | `mwalimupdf`, matching `wrangler.worker.jsonc` |
| Root directory | Repository root, shown as `/` or blank |
| Build environment | Node.js 24 LTS, specified in `.nvmrc` |
| Package manager | npm with the committed `package-lock.json` |
| Install command if requested | `npm ci` with development dependencies |
| Build command | `npm run build:cloudflare` |
| Deploy command | `npm run deploy:cloudflare` |
| Output directory field | Leave blank. Workers consumes the generated Wrangler configuration |
| Generated Worker | `dist/server/index.js` and its modules in `dist/server/assets/` |
| Static asset directory | `dist/client/` |
| Generated deployment configuration | `dist/server/wrangler.json` |

The deploy script runs `wrangler deploy --config dist/server/wrangler.json`. The Vite plugin writes this file with both output paths. Build and deploy from the same checkout. The Node build and Cloudflare build each replace `dist/`. Run the Cloudflare build last. For Pages, use the settings at the top of this guide.

The repository sets `nodejs_compat`, declares the `BROWSER` binding and disables version preview URLs. Check Browser Run availability, concurrency and usage limits for the account before launch. Each unpaid preview uses a browser session. The generated Worker does not start a Node listener or persist files to local disk.

## 2. Set variables in the right place

Use keys from **one** Supabase project. Every value with a `VITE_` prefix can appear in JavaScript downloaded by visitors.

| Name | Location | Value |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Workers Builds → build variables | Required HTTPS project origin, for example `https://PROJECT_REF.supabase.co`, without a trailing slash |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Workers Builds → build variables | Required publishable key or legacy `anon` JWT |
| `SUPABASE_SERVICE_ROLE_KEY` | Worker → Settings → Variables and Secrets → Secret | Required server key, either a Supabase secret key or the legacy `service_role` JWT. This bypasses row-level security |
| `LOVABLE_API_KEY` | Worker → Settings → Variables and Secrets → Secret | Optional for administrator AI syllabus drafting through the Lovable gateway. Workbook uploads work without it |
| `BROWSER` | Worker binding configured in `wrangler.worker.jsonc` | Browser Run resource. No key or text value is needed |
| `NODE_VERSION` | Build variable, if needed | Use `24` if the build image overrides `.nvmrc` |

The Worker reuses the two public build values for server calls. Changing either requires a new build. Set runtime secrets before enabling real traffic. Store them only in the Worker, never in build variables, source files, issue reports, screenshots or GitHub Actions logs. Use separate projects and credentials for staging and production.

The Cloudflare build selects hosted Supabase automatically. The local settings `VITE_BACKEND`, `PREVIEW_*`, `CHROMIUM_PATH`, `HOST` and `PORT` are unnecessary on Workers. No cron job is configured. No payment provider API key is used. This app uses Lipa Namba instructions and manual receipt verification.

## 3. Prepare Supabase before accepting users

1. Create a Supabase project or back up the existing project. In a fresh project, run each SQL file in [drizzle/migrations](drizzle/migrations) **once**, in numeric order from `0000` through `0010`. Use the SQL Editor or a trusted migration runner. For an existing installation, compare its migration history first and apply only missing migrations. Keep application builds separate from database changes.
2. Verify that `0010_document_access.sql` was applied. It restricts full workbook rows to administrators and the document service, adds preview and receipt tracking, and resets old simulated payments to pending. Leave row-level security enabled. Verify the public API exposes the intended public schema.
3. Under Supabase Auth, set the site URL to the canonical HTTPS origin. Allow that origin and its `/reset-password` path as redirect targets. Configure transactional email and optionally Google OAuth. The site metadata and default SMS wording currently use `mwalimupdf.online`. Review these and the public contact details if your domain changes.
4. Create and verify the administrator's account. In the trusted Supabase SQL Editor, replace the placeholder below with the confirmed account's UUID from Auth. Verify the returned user ID. If the account already has the role, the insert makes no change.

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from auth.users
where id = '<verified-user-uuid>'::uuid
  and email_confirmed_at is not null
on conflict (user_id, role) do nothing
returning user_id;
```

5. Sign in at `/auth`, then open `/admin`. A fresh database has 13 classes, 151 subjects, three document categories, nine sample content rows and a starter 2026 calendar. In **Admin → Content**, import verified subject workbooks and check each class. In **Calendar & periods**, import the approved calendars and review teaching weeks, breaks and period lengths. Keep provisional 2028 dates under review. Check prices, payment networks, Lipa Namba, merchant name and SMS wording in **Categories**.
6. The repository contains no copy of the running site's user accounts, order history, merchant settings or full private workbook library. Arrange any required transfer through a separate private database migration. Keep local auth keys, the test mailbox and testing accounts out of production. Preserve a backup before replacing classroom content.

## 4. Verify a release

The standard checks require Node.js 24 and npm. Use the two public project values in your local environment or an ignored `.env` file for the build. For offline checks with no Supabase account, the [workflow](.github/workflows/ci.yml) shows the synthetic build values. Never deploy a build made with those test values.

```sh
npm ci
npm audit
npm run check
npm run lint
npm test
npm run test:migrations
npm run build:cloudflare
npm run check:cloudflare
npm run test:cloudflare
npm run test:cloudflare -- --browser
```

The migration test creates a temporary local database. The Wrangler check is a dry run. The Worker smoke test intercepts outgoing database calls and uses fictional records. The optional last test starts local Chromium through Miniflare and may download a browser on first use. It verifies that an unpaid response contains only two JPEG previews and excludes protected lesson text.

In local testing with system Chromium, Miniflare logged a WebSocket disconnect during browser shutdown after both page captures had completed. The preview tests passed. Check the hosted Browser Run logs during staging. Investigate any disconnect before both expected images are returned.

For interactive testing, copy `.dev.vars.example` to the ignored `.dev.vars` and set a test project's server key. Use matching public values for the build, then run `npm run preview:cloudflare`. Treat all files in `dist/` as private build output. Wrangler uploads the configured Worker modules and static assets. Keep the entire build directory out of source control.

For a manual release, use `npx wrangler login` with your Cloudflare account. Add the runtime secret through the Worker dashboard or `npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY`, which prompts privately. Build with the production public values, run the dry run and deploy using `npm run deploy:cloudflare`. The included GitHub workflow needs no deployment token.

## 5. Verify the hosted service and cut over

- Test the Worker hostname before moving DNS. The homepage should show current pricing and promotions. Check a direct visit to the generator, sign-up, sign-in, password reset and the built-in access checks for `/admin`. The local development route `/local` should return 404.
- On staging, exercise all three generators. An invalid link must fail. Before payment, check that at most two watermarked page images appear and that downloads remain unavailable. Confirm that **Orders** shows the viewing teacher. Submitting a transaction ID must leave the order locked. Only confirm real funds after checking the merchant account. Use a separate test project to check the paid flow and verify Word and PDF downloads.
- Review rate limits for recovery, order creation and browser rendering. Recovery uses a phone number and school name. Treat document URLs as private access links. Exclude tokens and query strings from analytics and log exports. Avoid cache rules that override the Worker's private response headers.
- Add the intended custom domain under **Domains & Routes**. Check TLS, redirects and auth callback URLs. The default deployment also enables the Worker hostname. If only the custom domain should serve traffic, configure its route first and set `workers_dev` to `false` for the next release.
- Monitor Worker errors, CPU and memory usage, browser session limits and Supabase logs. Roll back application code through Worker deployments if needed. A Worker rollback leaves the database unchanged. Restore database backups or apply a reviewed corrective migration separately.

## Dependencies and maintenance

The npm package named `xlsx` in this project resolves to the pinned community distribution `@e965/xlsx@0.20.3` of SheetJS. The older npm release lacks fixes for spreadsheet parsing advisories. The lockfile pins package integrity. The local Tinbase mail dependency uses a patched Nodemailer override. Recheck workbook round trips, local account recovery and both builds when updating either dependency.

See [Cloudflare's TanStack Start guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/), [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/), [Browser Run](https://developers.cloudflare.com/browser-rendering/) and [Supabase API keys](https://supabase.com/docs/guides/api/api-keys).
