import { vi } from "vitest";
import type { ApiClient } from "../api";
import type { Prices } from "../types";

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

export function fakeApi(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    cities: vi.fn(async () => ["Santiago", "Valparaíso"]),
    prices: vi.fn(async () => SANTIAGO),
    listOrders: vi.fn(async () => []),
    createOrder: vi.fn(),
    ...overrides,
  };
}
