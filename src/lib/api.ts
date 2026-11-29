import type { NewOrder, Order, OrderStatus, Prices } from "./types";

/** Error returned by the API. `message` is the `detail` of its error body. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * FastAPI error body: `detail` is a string, or for validation errors (422) a
 * list of `{ msg }`.
 */
function detailText(body: unknown): string | undefined {
  const detail = (body as { detail?: unknown } | undefined)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((error: { msg?: string }) => error.msg).join("; ");
  return undefined;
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
      throw new ApiError(0, "No pudimos conectarnos con el servidor.");
    }

    const body: unknown = await response.json().catch(() => undefined);
    if (!response.ok) {
      throw new ApiError(response.status, detailText(body) ?? `Error ${response.status}`);
    }
    return body as T;
  }

  return {
    async cities() {
      return request<string[]>("/v1/cities");
    },
    prices(city) {
      return request<Prices>(`/v1/prices?city=${encodeURIComponent(city)}`);
    },
    async listOrders(status) {
      const query = status ? `?status=${encodeURIComponent(status)}` : "";
      return request<Order[]>(`/v1/orders${query}`, { auth: true });
    },
    async createOrder(input) {
      const body = JSON.stringify(input);
      return request<Order>("/v1/orders", { method: "POST", body, auth: true });
    },
  };
}
