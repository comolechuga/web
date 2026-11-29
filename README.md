# comolechuga web

The single-page app at **https://comolechuga.cl**: the existing website of the
comolechuga proof of concept. The same capabilities are also exposed to
ChatGPT through the [MCP server](https://github.com/comolechuga/mcp), and both
channels use the same [API](https://github.com/comolechuga/api).

| Page | Route | Auth |
|---|---|---|
| Search lettuce prices by city | `/` (`/?ciudad=Santiago`) | Public |
| My orders, filterable by status | `/pedidos` (`?estado=pending\|shipped\|delivered`) | Signed in |
| Create an order with a quote (unit price × quantity + $2.990 shipping) | `/pedidos/nuevo` | Signed in |

Each order shows the channel that created it, from the API's `created_by`:
**Sitio web** when `client_id` is this SPA's client id (known at build time),
**Documentación de la API** when it is the client of the API's Swagger UI at
`https://api.comolechuga.cl/docs`, and **ChatGPT vía MCP** / **Asistente IA vía MCP** when an `actor` is present (the
MCP's On-Behalf-Of token exchange records the original client). Orders placed
in ChatGPT therefore show up next to the ones placed on the website.

UI copy is Spanish (Chile); code and docs are English.

## Architecture role

```
Browser ──login (code + PKCE)──▶ Auth0 comolechuga-dev
   │
   └── fetch, Bearer aud=https://api.comolechuga.cl ──▶ api.comolechuga.cl
```

- React 19 + Vite + TypeScript, no UI framework, a ~60-line History API router.
- `@auth0/auth0-react` with authorization code + PKCE, `audience
  https://api.comolechuga.cl`, scopes `openid profile email orders:read
  orders:write offline_access`.
- Public calls (`/v1/cities`, `/v1/prices`) send no token. Order calls attach
  the access token. The API enforces scopes and ownership; the SPA filters
  nothing on its own.
- Static files live in the platform-owned bucket behind the load balancer and
  Cloud CDN. `index.html` doubles as the not-found page, so deep links such as
  `/pedidos` load the app shell (with HTTP 404, accepted for the PoC).

### Token storage

Tokens are cached in `localStorage`, with refresh token rotation enabled on
the client. The reason: the tenant uses its canonical `*.auth0.com` domain, so
silent authentication through a hidden iframe is a third-party cookie request
that Safari, Firefox and increasingly Chrome block. With an in-memory cache
every page reload would bounce the user through the login page. The risks of
`localStorage` (XSS can read tokens) are reduced by: rotating refresh tokens
with reuse detection, short access tokens (15 min), no third-party scripts,
and a Content Security Policy `<meta>` tag added at build time
(`script-src 'self'`, `connect-src` limited to the API and Auth0).

Note: the API resource server currently has `allow_offline_access = false`,
so Auth0 issues no refresh token for this audience. The app then keeps the
cached access token for its 15 minutes and afterwards tries the iframe
fallback; if the browser blocks it, the user is asked to sign in again
(usually a one-click redirect because the Auth0 session is still alive).

## Local development

Requires Node.js 24.

```sh
npm install
cp .env.example .env.local
# Fill in the SPA client id (public value):
terraform -chdir=infra init
terraform -chdir=infra output -raw client_id
# or: auth0 apps list | grep comolechuga-web
npm run dev    # http://localhost:5173
```

The dev server runs on `http://localhost:5173` (strict port) and talks to the
production API, whose CORS policy allows that origin. The Auth0 client lists
`http://localhost:5173` as a callback, logout URL and web origin, so login
works locally too. Localhost is not a "verifiable" first-party origin, so
Auth0 shows a consent screen there; production does not.

## Tests

```sh
npm run typecheck
npm test          # vitest + Testing Library (jsdom)
npm run build
```

Tests cover the API client (token only on protected routes, error mapping),
quote and channel logic, and the pages: public price search, the login gate
with `returnTo`, the quote and order submission, and order filtering with the
channel badge.

## Infrastructure (`infra/`)

Terraform, state in `gs://lettuce-mcp-tfstate/web`, platform outputs read
from remote state.

- `auth0_client.web`: `comolechuga-web`, `app_type = spa`, first-party, OIDC
  conformant, callbacks / logout URLs / web origins `https://comolechuga.cl`
  and `http://localhost:5173`, rotating refresh tokens (30 days absolute, 7
  days idle), token endpoint auth `none`.
- `auth0_connection_client.web`: enables `google-oauth2` and
  `Username-Password-Authentication` for the SPA. The connections themselves
  are domain connections owned by `platform`; domain-level availability only
  applies to third-party clients, so a first-party client needs its own
  association. `auth0_connection_client` manages just that one association
  (unlike `auth0_connection_clients`, which would own the full list).
- `auth0_client_grant.web_api`: `subject_type = user` grant to
  `https://api.comolechuga.cl` with `orders:read orders:write`, required
  because the API uses `require_client_grant` for user tokens. The resource
  server is owned by the `api` repository and must exist first.
- Output `client_id`.

Locally run only `terraform plan -var auth0_cli_login=true`. Applies happen in CI.

## Deployment

`.github/workflows/deploy.yml` runs on every push to `main`:

1. `npm ci`, typecheck and tests.
2. Workload Identity Federation as `ci-web@lettuce-mcp.iam.gserviceaccount.com`
   (only rights: object admin on the web bucket, state access).
3. `terraform apply` (SPA client, connections, grant), then read `client_id`.
4. `npm run build` with `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`,
   `VITE_AUTH0_AUDIENCE`, `VITE_API_BASE_URL` and `VITE_API_DOCS_CLIENT_ID`
   (read from the api repo's Terraform state).
5. Upload: hashed `assets/` with `gcloud storage rsync` and
   `Cache-Control: public, max-age=31536000, immutable`; `index.html` and the
   other unhashed top-level files with `gcloud storage cp` and
   `Cache-Control: no-cache` so the CDN revalidates them; finally
   `rsync --delete-unmatched-destination-objects` on `assets/` removes hashed
   files from previous builds. CI cannot invalidate the CDN, so cache headers
   do all the work. `ci-web` cannot read bucket metadata, which `rsync`
   requires for a bucket-root destination, so top-level files are copied one
   by one and a file removed from `public/` stays in the bucket until deleted
   by hand.
6. Smoke test: the deployed bundle contains the new client id.

## Assets

`public/` holds the lettuce icon in several sizes (favicon, header logo, PWA
icons) and `hero.webp`, an illustration generated once with
`google/gemini-3.1-flash-image` through OpenRouter using the icon as a style
reference, then background-removed and compressed (~105 KB). The palette in
`src/styles.css` is derived from the icon's greens.
