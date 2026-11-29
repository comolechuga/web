import { vi } from "vitest";
import type { ApiClient } from "../api";
import type { Prices } from "../types";

export const SANTIAGO: Prices = {
  city: "Santiago",
  currency: "CLP",
  prices: [
    { variety: "escarola", unitPrice: 890 },
    { variety: "costina", unitPrice: 1020 },
    { variety: "hidroponica", unitPrice: 1430 },
    { variety: "morada", unitPrice: 1650 },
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
