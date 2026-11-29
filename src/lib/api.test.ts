import { describe, expect, it, vi } from "vitest";
import { ApiError, createApiClient } from "./api";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("createApiClient", () => {
  it("calls public routes without a token", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(200, { city: "Viña del Mar", currency: "CLP", prices: [] }));
    const getToken = vi.fn(async () => "token");
    const api = createApiClient("https://api.example", getToken, fetchImpl);

    await api.prices("viña del mar");

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.example/v1/prices?city=vi%C3%B1a%20del%20mar");
    expect(new Headers(init.headers).has("authorization")).toBe(false);
    expect(getToken).not.toHaveBeenCalled();
  });

  it("sends the bearer token and the status filter to protected routes", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(200, []));
    const api = createApiClient("https://api.example", async () => "abc", fetchImpl);

    await expect(api.listOrders("shipped")).resolves.toEqual([]);

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.example/v1/orders?status=shipped");
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer abc");
  });

  it("posts new orders as JSON", async () => {
    const order = { id: "o1" };
    const fetchImpl = vi.fn(async () => jsonResponse(201, order));
    const api = createApiClient("https://api.example", async () => "abc", fetchImpl);
    const input = { city: "Santiago", variety: "costina" as const, quantity: 2, address: "Av. Siempre Viva 742" };

    await expect(api.createOrder(input)).resolves.toEqual(order);

    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual(input);
    expect(new Headers(init.headers).get("content-type")).toBe("application/json");
  });

  it("turns FastAPI error bodies into ApiError", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(404, { detail: "Unknown city \"Gotham\"." }));
    const api = createApiClient("https://api.example", async () => "abc", fetchImpl);

    const error = await api.prices("Gotham").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, message: 'Unknown city "Gotham".' });
  });

  it("joins validation error messages", async () => {
    const detail = [{ loc: ["body", "quantity"], msg: "Input should be less than or equal to 50" }];
    const fetchImpl = vi.fn(async () => jsonResponse(422, { detail }));
    const api = createApiClient("https://api.example", async () => "abc", fetchImpl);
    const input = { city: "Santiago", variety: "costina" as const, quantity: 51, address: "Av. Siempre Viva 742" };

    const error = await api.createOrder(input).catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 422, message: "Input should be less than or equal to 50" });
  });

  it("reports network failures", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    const api = createApiClient("https://api.example", async () => "abc", fetchImpl);
    await expect(api.cities()).rejects.toMatchObject({ status: 0 });
  });
});
