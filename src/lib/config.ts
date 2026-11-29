// Build-time configuration, declared in src/env.ts. None of it is
// secret: an SPA client id is public by design.
import {
  PUBLIC_API_BASE_URL,
  PUBLIC_API_DOCS_CLIENT_ID,
  PUBLIC_AUTH0_AUDIENCE,
  PUBLIC_AUTH0_CLIENT_ID,
  PUBLIC_AUTH0_DOMAIN,
} from "$app/env/public";

export const config = {
  auth0Domain: PUBLIC_AUTH0_DOMAIN,
  auth0ClientId: PUBLIC_AUTH0_CLIENT_ID,
  auth0Audience: PUBLIC_AUTH0_AUDIENCE,
  apiBaseUrl: PUBLIC_API_BASE_URL.replace(/\/+$/, ""),
  /** Auth0 client of the API's Swagger UI (/docs), to label its orders. */
  apiDocsClientId: PUBLIC_API_DOCS_CLIENT_ID,
};

/** Scopes requested at login. offline_access yields a rotating refresh token. */
export const AUTH0_SCOPE = "openid profile email orders:read orders:write offline_access";
