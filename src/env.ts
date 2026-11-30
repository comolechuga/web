// Build-time settings, inlined into the bundle. None of them are secrets: SPA
// client ids are public by design. Locally they come from `.env` (git-ignored,
// see .env.example); CI sets them from the Terraform outputs (infra/).
import { defineEnvVars } from "@sveltejs/kit/env";

const buildTimePublic = { public: true, static: true } as const;

export const variables = defineEnvVars({
  PUBLIC_AUTH0_DOMAIN: buildTimePublic,
  PUBLIC_AUTH0_CLIENT_ID: buildTimePublic,
  PUBLIC_AUTH0_AUDIENCE: buildTimePublic,
  PUBLIC_API_BASE_URL: buildTimePublic,
  /** Auth0 client of the API's Swagger UI (/docs), to label its orders. */
  PUBLIC_API_DOCS_CLIENT_ID: buildTimePublic,
});
