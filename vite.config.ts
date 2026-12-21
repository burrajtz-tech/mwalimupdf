import { defineConfig, loadEnv } from "vite";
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
    },
    ...(worker
      ? {
          envPrefix: ["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"],
          build: { minify: true },
        }
      : {}),
    plugins: [
      ...(worker
        ? cloudflare({
            configPath: "wrangler.worker.jsonc",
            viteEnvironment: { name: "ssr" },
            remoteBindings: false,
          })
        : []),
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
