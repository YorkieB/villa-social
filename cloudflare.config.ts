import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "1a8428a800c31c9ee8d9c82093e92f8e",
  worker: defineWorker({
    name: "villa-social",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-05",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      CLOUDFLARE_ACCOUNT_ID: bindings.text("1a8428a800c31c9ee8d9c82093e92f8e"),
      YOTI_BASE_URL: bindings.text("https://api.yoti.com/sandbox/idverify/v1"),
      CLOUDFLARE_API_TOKEN: bindings.secret(),
      GIPHY_API_KEY: bindings.secret(),
      YOTI_CLIENT_SDK_ID: bindings.secret(),
      YOTI_PEM_KEY: bindings.secret(),
    },
  }),
});
