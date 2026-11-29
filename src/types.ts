// Types from the API contract (platform/docs/contracts.md, section 8).

export const VARIETIES = ["escarola", "costina", "hidroponica", "morada"] as const;
export type Variety = (typeof VARIETIES)[number];

export const ORDER_STATUSES = ["pending", "shipped", "delivered"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Prices {
  city: string;
  currency: "CLP";
  prices: { variety: Variety; unitPrice: number }[];
}

export interface Order {
  id: string;
  city: string;
  variety: Variety;
  quantity: number;
  address: string;
  unitPrice: number;
  shippingFee: number;
  total: number;
  currency: "CLP";
  status: OrderStatus;
  createdAt: string;
  createdBy?: {
    clientId: string;
    actor?: string;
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
