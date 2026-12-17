import { build as bundle } from "esbuild";
import { defineConfig, loadEnv } from "vite";
import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import { validatePublicConfig } from "./build/public-config";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode, command }) => {
  const worker = mode === "cloudflare";
  const config = loadEnv(mode, process.cwd(), "VITE_");
  if ((worker && command === "build") || (!worker && config["VITE_BACKEND"] === "supabase"))
    validatePublicConfig(config);
  return {
    resolve: {
      tsconfigPaths: true,
      alias: worker
        ? [
            {
              find: /^\.\/preview\.server$/,
              replacement: fileURLToPath(
                new URL("./src/lib/preview-cloudflare.server.ts", import.meta.url),
              ),
            },
          ]
        : [],
    },
    ...(worker
      ? {
          envPrefix: ["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"],
          build: { minify: true },
        }
      : { ssr: { external: ["playwright-core"] } }),
    plugins: [
      ...(worker
        ? cloudflare({
            configPath: "wrangler.worker.jsonc",
            viteEnvironment: { name: "ssr" },
            remoteBindings: false,
          })
        : []),
      // The preview server renders the same React component as the paid exports.
      // Bundle its isolated browser entry at build time, without authentication or routing.
      {
        name: "private-preview-renderer",
        resolveId(id) {
          return id === "virtual:preview-renderer" ? "\0" + id : null;
        },
        async load(id) {
          if (id !== "\0virtual:preview-renderer") return;
          const result = await bundle({
            entryPoints: ["src/components/docs/render-preview.tsx"],
            bundle: true,
            minify: true,
            write: false,
            metafile: true,
            format: "iife",
            platform: "browser",
            jsx: "automatic",
            define: { "process.env.NODE_ENV": '"production"' },
          });
          for (const file of Object.keys(result.metafile.inputs)) this.addWatchFile(file);
          return "export default " + JSON.stringify(result.outputFiles[0]!.text);
        },
      },
      tailwindcss(),
      tanstackStart({ server: { entry: "server" } }),
      react(),
    ],
    server: {
      fs: {
        deny: [
          "**/.data/**",
          "**/.env*",
          "**/.dev.vars*",
          "**/.wrangler/**",
          "**/*.{crt,pem}",
          "**/.git/**",
        ],
      },
    },
  };
});
