import { SHIPPING_FEE_CLP, type Order, type OrderStatus, type Variety } from "./types";

const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });
const dateTime = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeStyle: "short" });

export function formatClp(amount: number): string {
  return clp.format(amount);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateTime.format(date);
}

export const VARIETY_LABELS: Record<Variety, string> = {
  escarola: "Escarola",
  costina: "Costina",
  hidroponica: "Hidropónica",
  morada: "Morada",
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  shipped: "En camino",
  delivered: "Entregado",
};

export interface Quote {
  unitPrice: number;
  quantity: number;
  subtotal: number;
  shippingFee: number;
  total: number;
}

/** Same formula as the API: unit price × quantity + fixed shipping. */
export function quoteOrder(unitPrice: number, quantity: number): Quote {
  const subtotal = unitPrice * quantity;
  return { unitPrice, quantity, subtotal, shippingFee: SHIPPING_FEE_CLP, total: subtotal + SHIPPING_FEE_CLP };
}

export type Channel = "web" | "docs" | "chatgpt" | "agent" | "other";

export interface ChannelInfo {
  channel: Channel;
  label: string;
  detail?: string;
}

/**
 * Describes which channel created an order. Tokens issued to this SPA carry
 * its own client id; tokens obtained by the MCP through On-Behalf-Of token
 * exchange carry an `actor` (the original client, e.g. ChatGPT). Orders placed
 * from the API's Swagger UI carry its client id.
 */
export function describeChannel(
  createdBy: Order["created_by"],
  clients: { web: string; apiDocs: string },
): ChannelInfo {
  const { client_id: clientId, actor } = createdBy;
  if (actor) {
    const isChatGpt = /chatgpt|openai/i.test(actor);
    return {
      channel: isChatGpt ? "chatgpt" : "agent",
      label: isChatGpt ? "ChatGPT vía MCP" : "Asistente IA vía MCP",
      detail: `Actor: ${actor} · Cliente: ${clientId}`,
    };
  }
  if (clients.web && clientId === clients.web) {
    return { channel: "web", label: "Sitio web", detail: `Cliente: ${clientId}` };
  }
  if (clients.apiDocs && clientId === clients.apiDocs) {
    return { channel: "docs", label: "Documentación de la API", detail: `Cliente: ${clientId}` };
  }
  return { channel: "other", label: "Otra aplicación", detail: `Cliente: ${clientId}` };
}
