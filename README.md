# MwalimuPDF

MwalimuPDF helps Tanzanian teachers prepare schemes of work, lesson plans and logbooks in English and Kiswahili. Teachers preview up to two watermarked pages. Full PDF and Word exports require an administrator to confirm payment or grant an exemption.

## Cloudflare Pages at mwalimupdf.pages.dev

Connect the repository root on branch `main`. Select framework preset **None**, build command `npm run build:pages`, output directory `pages-release` and Node.js 24. The standard `npm run build` also selects Pages when Cloudflare sets `CF_PAGES=1`. The build produces a Pages Function in advanced mode and static assets. The root `wrangler.jsonc` configures Browser Run and Node compatibility.

Set `SUPABASE_SERVICE_ROLE_KEY` as an encrypted production secret under Settings → Variables and Secrets. Redeploy after changing it. The original project's public URL and publishable key are in `build/pages-public.json`. To change projects, override both public variables together. Verify the database migrations and allow the production site and its `/reset-password` redirect in Supabase Auth. Local preview records are excluded. The repository includes a production build for Pages projects with a blank build command. Refresh `pages-release` with `npm run build:pages` before committing app changes.

Test with `npm run build:pages` followed by `npx wrangler pages dev pages-release`. Never publish the repository root or a Node build as static files.

## Separate deployment to Workers

Use **Workers with Static Assets**, a hosted Supabase project and a Browser Run binding. Follow [the deployment guide](DEPLOYMENT.md) to configure the database, GitHub builds, credentials and first administrator.

| Setting | Value |
| --- | --- |
| Project root | Repository root |
| Node.js for the build | 24 LTS |
| Install | `npm ci` |
| Build | `npm run build:cloudflare` |
| Deploy | `npm run deploy:cloudflare` |
| Generated entry and assets | `dist/server/index.js` and `dist/client/` |
| Generated Wrangler configuration | `dist/server/wrangler.json` |

The Cloudflare build reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Provide `SUPABASE_SERVICE_ROLE_KEY` as an encrypted runtime secret in the Worker. Keep all credentials and database exports out of Git.

## Run a private local copy

With Node.js 24 and a local Chromium installation, run the following commands.

```sh
npm ci
npm run build
npm start
```

Open [localhost on port 3000](http://localhost:3000/). See [SETUP.md](SETUP.md) for Chromium installation, test accounts and administrator operations. See [CURRICULUM.md](CURRICULUM.md) for subject coverage. The local server runs its own database under `.data/`. The Cloudflare Worker uses hosted Supabase.

## Verify changes

Run `npm run check`, `npm run lint`, `npm test` and `npm run test:migrations`. The [GitHub workflow](.github/workflows/ci.yml) checks both builds, runs a Wrangler dry run and exercises the compiled Worker with synthetic data. It has read-only repository permissions and performs no deployment.
