// Stand-ins for SvelteKit's router and the Auth0 session, used with vi.mock in
// the page tests. They are reactive, like the real ones.
import { vi } from "vitest";
import type { ApiClient } from "../lib/api";
import type { Prices } from "../lib/types";

export const SANTIAGO: Prices = {
  city: "Santiago",
  currency: "CLP",
  prices: [
    { variety: "escarola", unit_price: 890 },
    { variety: "costina", unit_price: 1020 },
    { variety: "hidroponica", unit_price: 1430 },
    { variety: "morada", unit_price: 1650 },
  ],
};

export const page = $state({ url: new URL("http://localhost/") });

export const goto = vi.fn(async (to: string) => {
  page.url = new URL(to, page.url);
});

export const session = $state({
  isLoading: false,
  isAuthenticated: true,
  user: undefined,
  login: vi.fn(),
  logout: vi.fn(),
  start: vi.fn(),
});

export const api: ApiClient = {
  cities: vi.fn(),
  prices: vi.fn(),
  listOrders: vi.fn(),
  createOrder: vi.fn(),
};

/** Resets the mocks and opens `url` signed in. */
export function visit(url: string): void {
  page.url = new URL(url, "http://localhost");
  session.isAuthenticated = true;
  session.login = vi.fn();
  goto.mockClear();
  api.cities = vi.fn(async () => ["Santiago", "Valparaíso"]);
  api.prices = vi.fn(async () => SANTIAGO);
  api.listOrders = vi.fn(async () => []);
  api.createOrder = vi.fn();
}
