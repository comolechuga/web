// Build-time configuration. Vite inlines VITE_* variables into the bundle;
// none of them are secrets (an SPA client id is public by design).

export interface AppConfig {
  auth0Domain: string;
  auth0ClientId: string;
  /** Auth0 client of the API's Swagger UI (/docs), to label its orders. */
  apiDocsClientId: string;
  auth0Audience: string;
  apiBaseUrl: string;
}

const env = import.meta.env;

export const config: AppConfig = {
  auth0Domain: env.VITE_AUTH0_DOMAIN ?? "comolechuga-dev.us.auth0.com",
  auth0ClientId: env.VITE_AUTH0_CLIENT_ID ?? "",
  apiDocsClientId: env.VITE_API_DOCS_CLIENT_ID ?? "",
  auth0Audience: env.VITE_AUTH0_AUDIENCE ?? "https://api.comolechuga.cl",
  apiBaseUrl: (env.VITE_API_BASE_URL ?? "https://api.comolechuga.cl").replace(/\/+$/, ""),
};

/** Scopes requested at login. offline_access yields a rotating refresh token. */
export const AUTH0_SCOPE = "openid profile email orders:read orders:write offline_access";
