import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../lib/api";
import type { Order } from "../lib/types";
import { api, page, SANTIAGO, session, visit } from "../test/mocks.svelte";
import PricesPage from "./+page.svelte";
import OrdersPage from "./pedidos/+page.svelte";
import NewOrderPage from "./pedidos/nuevo/+page.svelte";

vi.mock("$app/state", async () => import("../test/mocks.svelte"));
vi.mock("$app/navigation", async () => import("../test/mocks.svelte"));
vi.mock("#lib/session.svelte.ts", async () => import("../test/mocks.svelte"));

describe("prices page", () => {
  it("searches prices without signing in and links each variety to the order form", async () => {
    visit("/");
    session.isAuthenticated = false;
    render(PricesPage);

    await userEvent.type(screen.getByLabelText(/dónde quieres recibir/i), "santiago");
    await userEvent.click(screen.getByRole("button", { name: "Ver precios" }));

    expect(await screen.findByRole("heading", { name: "Precios en Santiago" })).toBeInTheDocument();
    expect(api.prices).toHaveBeenCalledWith("santiago");
    expect(page.url.search).toBe("?ciudad=santiago");
    const link = screen.getByRole("link", { name: "Pedir Morada en Santiago" });
    expect(link).toHaveAttribute("href", "/pedidos/nuevo?ciudad=Santiago&variedad=morada");
  });

  it("shows the API message for an unknown city", async () => {
    visit("/?ciudad=Gotham");
    api.prices = vi.fn(async () => {
      throw new ApiError(404, "Ciudad no soportada. Prueba con Santiago.");
    });
    render(PricesPage);
    expect(await screen.findByRole("alert")).toHaveTextContent("Ciudad no soportada");
  });
});

describe("new order page", () => {
  it("asks anonymous users to sign in", async () => {
    visit("/pedidos/nuevo?ciudad=Santiago");
    session.isAuthenticated = false;
    render(NewOrderPage);

    await userEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(session.login).toHaveBeenCalled();
  });

  it("shows the quote and creates the order with the canonical city", async () => {
    visit("/pedidos/nuevo?ciudad=santiago&variedad=morada");
    api.createOrder = vi.fn(async () => ({ id: "ord_1" }) as Order);
    render(NewOrderPage);

    const quantity = await screen.findByLabelText("Cantidad (unidades)");
    await userEvent.clear(quantity);
    await userEvent.type(quantity, "4");
    await userEvent.type(screen.getByLabelText("Dirección de entrega"), "Av. Providencia 1234, depto 56");

    // 4 × 1650 + 2990 shipping
    expect(await screen.findByTestId("quote-total")).toHaveTextContent("$9.590");
    await userEvent.click(screen.getByRole("button", { name: /confirmar pedido por \$9\.590/i }));

    expect(api.createOrder).toHaveBeenCalledWith({
      city: SANTIAGO.city,
      variety: "morada",
      quantity: 4,
      address: "Av. Providencia 1234, depto 56",
    });
    expect(page.url.pathname + page.url.search).toBe("/pedidos?nuevo=ord_1");
  });

  it("keeps the submit button disabled while the address is too short", async () => {
    visit("/pedidos/nuevo?ciudad=Santiago");
    render(NewOrderPage);
    await screen.findByTestId("quote-total");
    await userEvent.type(screen.getByLabelText("Dirección de entrega"), "abc");
    expect(screen.getByRole("button", { name: /confirmar pedido/i })).toBeDisabled();
  });

  it("shows why an order was rejected", async () => {
    visit("/pedidos/nuevo?ciudad=Santiago");
    api.createOrder = vi.fn(async () => {
      throw new ApiError(422, "Input should be less than or equal to 50");
    });
    render(NewOrderPage);
    await screen.findByTestId("quote-total");
    await userEvent.type(screen.getByLabelText("Dirección de entrega"), "Av. Providencia 1234");
    await userEvent.click(screen.getByRole("button", { name: /confirmar pedido por/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("less than or equal to 50");
  });
});

describe("orders page", () => {
  const order = (id: string, createdBy: Order["created_by"]): Order => ({
    id,
    city: "Santiago",
    variety: "costina",
    quantity: 2,
    address: "Av. Siempre Viva 742",
    unit_price: 1020,
    shipping_fee: 2990,
    total: 5030,
    currency: "CLP",
    status: "shipped",
    created_at: "2026-11-29T15:00:00Z",
    created_by: createdBy,
  });

  it("lists orders with their channel and filters by status", async () => {
    visit("/pedidos");
    api.listOrders = vi.fn(async () => [
      order("a", { client_id: "IcwhZDkTxzP1p3rOaNC6RnBZBMnO4N9E", actor: null }),
      order("b", { client_id: "mcp-obo", actor: "https://chatgpt.com/oauth/client.json" }),
    ]);
    render(OrdersPage);

    const items = await screen.findAllByRole("listitem");
    expect(within(items[0]!).getByText("Sitio web")).toBeInTheDocument();
    expect(within(items[1]!).getByText("ChatGPT vía MCP")).toBeInTheDocument();
    expect(within(items[0]!).getByText("En camino")).toBeInTheDocument();
    expect(api.listOrders).toHaveBeenLastCalledWith(undefined);

    await userEvent.click(screen.getByRole("radio", { name: "Entregado" }));
    expect(api.listOrders).toHaveBeenLastCalledWith("delivered");
    expect(page.url.search).toBe("?estado=delivered");
  });

  it("shows an empty state and reloads on demand", async () => {
    visit("/pedidos");
    render(OrdersPage);
    expect(await screen.findByText("Aún no tienes pedidos.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Actualizar" }));
    expect(api.listOrders).toHaveBeenCalledTimes(2);
  });
});
