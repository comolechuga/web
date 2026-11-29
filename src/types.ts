// Types from the API contract (platform/docs/contracts.md, section 8). The
// API follows FastAPI defaults, so fields are snake_case.

export const VARIETIES = ["escarola", "costina", "hidroponica", "morada"] as const;
export type Variety = (typeof VARIETIES)[number];

export const ORDER_STATUSES = ["pending", "shipped", "delivered"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Prices {
  city: string;
  currency: "CLP";
  prices: { variety: Variety; unit_price: number }[];
}

export interface Order {
  id: string;
  city: string;
  variety: Variety;
  quantity: number;
  address: string;
  unit_price: number;
  shipping_fee: number;
  total: number;
  currency: "CLP";
  status: OrderStatus;
  created_at: string;
  created_by: {
    client_id: string;
    actor: string | null;
  };
}

export interface NewOrder {
  city: string;
  variety: Variety;
  quantity: number;
  address: string;
}

export const SHIPPING_FEE_CLP = 2990;
export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 50;
