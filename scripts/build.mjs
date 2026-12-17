import { execFileSync } from "node:child_process";
import { cp, mkdtemp, rename, rm, writeFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import defaults from "../build/pages-public.json" with { type: "json" };

const pages = process.env.CF_PAGES === "1" || process.argv.includes("--pages");
const vite = fileURLToPath(new URL("../node_modules/vite/bin/vite.js", import.meta.url));
if (!pages) {
  execFileSync(process.execPath, [vite, "build"], { stdio: "inherit" });
} else {
  // The fallback contains only the same public settings sent to every browser.
  const env = { ...defaults, ...process.env };
  execFileSync(process.execPath, [vite, "build", "--mode", "cloudflare"], {
    stdio: "inherit",
    env,
  });
  // Stage a clean Pages output. Never serve the server bundle as static files.
  // Pages uses the root config, not the Vite Worker deployment redirect.
  await rm(".wrangler/deploy/config.json", { force: true });
  const stage = await mkdtemp(".pages-");
  await rename("dist/client", stage + "/site");
  await rename("dist/server", stage + "/site/_worker.js");
  await rm(stage + "/site/_worker.js/wrangler.json");
  await rm(stage + "/site/.assetsignore", { force: true });
  const exclude = (await readdir(stage + "/site"))
    .filter((name) => name !== "_worker.js")
    .map((name) => (name === "assets" ? "/assets/*" : "/" + name));
  await writeFile(
    stage + "/site/_routes.json",
    JSON.stringify({ version: 1, include: ["/*"], exclude }),
  );
  await rm("dist", { recursive: true });
  await rename(stage + "/site", "dist");
  await rm("pages-release", { force: true, recursive: true });
  await cp("dist", "pages-release", { recursive: true });
  await rm(stage, { recursive: true });
}
