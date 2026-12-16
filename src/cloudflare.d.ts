declare module "cloudflare:workers" {
  export const env: { readonly BROWSER: import("@cloudflare/playwright").BrowserWorker };
}
