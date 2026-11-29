import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { svelteTesting } from "@testing-library/svelte/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "PUBLIC_");
  type Origin = `https://${string}.${string}`;
  const auth0Origin = `https://${env.PUBLIC_AUTH0_DOMAIN}` as Origin;
  const apiOrigin = new URL(env.PUBLIC_API_BASE_URL ?? "https://api.comolechuga.cl").origin as Origin;

  return {
    plugins: [
      sveltekit({
        // Single-page app: every route is served by index.html, which is also
        // the bucket's not-found page (platform repository).
        adapter: adapter({ fallback: "index.html" }),
        // The bucket cannot send response headers, so the policy is a <meta>
        // tag. SvelteKit adds the hash of its inline bootstrap script.
        csp: {
          mode: "hash",
          directives: {
            "default-src": ["self"],
            "script-src": ["self"],
            // SvelteKit's route announcer (#svelte-announcer) has an inline
            // style attribute; this allows exactly that attribute. app.css
            // also hides the announcer, in case a new SvelteKit version
            // changes the attribute and the hash stops matching.
            "style-src": ["self", "unsafe-hashes", "sha256-S8qMpvofolR8Mpjy4kQvEm7m1q8clzU4dfDH0AmvZjo="],
            "img-src": ["self", "data:", "https:"],
            "connect-src": ["self", apiOrigin, auth0Origin],
            "frame-src": [auth0Origin],
            "object-src": ["none"],
            "base-uri": ["self"],
            "form-action": ["self"],
          },
        },
      }),
      svelteTesting(),
    ],
    server: { port: 5173, strictPort: true },
    preview: { port: 5173, strictPort: true },
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test/setup.ts"],
      restoreMocks: true,
    },
  };
});
