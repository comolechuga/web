import react from "@vitejs/plugin-react";
import { loadEnv, type Plugin } from "vite";
import { defineConfig } from "vitest/config";

/**
 * Adds a Content Security Policy to the production index.html. The bucket
 * cannot send custom response headers, so a <meta> tag is used. Development
 * builds skip it because Vite's dev server injects inline scripts.
 */
function contentSecurityPolicy(env: Record<string, string>): Plugin {
  const auth0Origin = `https://${env.VITE_AUTH0_DOMAIN || "comolechuga-dev.us.auth0.com"}`;
  const apiOrigin = new URL(env.VITE_API_BASE_URL || "https://api.comolechuga.cl").origin;
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data: https:",
    `connect-src 'self' ${apiOrigin} ${auth0Origin}`,
    `frame-src ${auth0Origin}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return {
    name: "content-security-policy",
    apply: "build",
    transformIndexHtml: () => [
      { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: policy }, injectTo: "head-prepend" },
    ],
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "VITE_");
  return {
    plugins: [react(), contentSecurityPolicy(env)],
    server: { port: 5173, strictPort: true },
    preview: { port: 5173, strictPort: true },
    build: { assetsDir: "assets", sourcemap: false },
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test/setup.ts"],
      restoreMocks: true,
      env: { VITE_AUTH0_CLIENT_ID: "test-web-client" },
    },
  };
});
