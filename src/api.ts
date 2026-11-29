import type { NewOrder, Order, OrderStatus, Prices } from "./types";

/** Error returned by the API, with the contract's `{ error, message }` body. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Returns an access token for the API, or throws if the user must sign in. */
export type TokenProvider = () => Promise<string>;

export interface ApiClient {
  cities(): Promise<string[]>;
  prices(city: string): Promise<Prices>;
  listOrders(status?: OrderStatus): Promise<Order[]>;
  createOrder(input: NewOrder): Promise<Order>;
}

export function createApiClient(
  baseUrl: string,
  getToken: TokenProvider,
  fetchImpl: typeof fetch = (...args) => fetch(...args),
): ApiClient {
  async function request<T>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
    const { auth = false, ...rest } = init;
    const headers = new Headers(rest.headers);
    headers.set("accept", "application/json");
    if (rest.body !== undefined) headers.set("content-type", "application/json");
    if (auth) headers.set("authorization", `Bearer ${await getToken()}`);

    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, { ...rest, headers });
    } catch {
      throw new ApiError(0, "network_error", "No pudimos conectarnos con el servidor.");
    }

    const body: unknown = await response.json().catch(() => undefined);
    if (!response.ok) {
      const { error, message } = (body ?? {}) as { error?: string; message?: string };
      throw new ApiError(
        response.status,
        error ?? `http_${response.status}`,
        message ?? `Error ${response.status}`,
      );
    }
    return body as T;
  }

  return {
    async cities() {
      return (await request<{ cities: string[] }>("/v1/cities")).cities;
    },
    prices(city) {
      return request<Prices>(`/v1/prices?city=${encodeURIComponent(city)}`);
    },
    async listOrders(status) {
      const query = status ? `?status=${encodeURIComponent(status)}` : "";
      return (await request<{ orders: Order[] }>(`/v1/orders${query}`, { auth: true })).orders;
    },
    async createOrder(input) {
      const body = JSON.stringify(input);
      return (await request<{ order: Order }>("/v1/orders", { method: "POST", body, auth: true })).order;
    },
  };
}
