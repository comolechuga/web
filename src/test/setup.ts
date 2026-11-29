import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// Outside SvelteKit's dev server there is no $app/env/public; use the
// production values from .env (see src/env.ts).
vi.mock("$app/env/public", () => ({
  PUBLIC_AUTH0_DOMAIN: "comolechuga-dev.us.auth0.com",
  PUBLIC_AUTH0_CLIENT_ID: "IcwhZDkTxzP1p3rOaNC6RnBZBMnO4N9E",
  PUBLIC_AUTH0_AUDIENCE: "https://api.comolechuga.cl",
  PUBLIC_API_BASE_URL: "https://api.comolechuga.cl",
  PUBLIC_API_DOCS_CLIENT_ID: "frezvZEZzDDdMJLqwHwz89GmHfwsuMNM",
}));
