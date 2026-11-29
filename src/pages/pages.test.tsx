import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RouterProvider } from "../router";
import { fakeApi, SANTIAGO } from "../test/helpers";
import type { Order } from "../types";
import { NewOrderPage } from "./NewOrderPage";
import { OrdersPage } from "./OrdersPage";
import { PricesPage } from "./PricesPage";

const auth = vi.hoisted(() => ({
  isAuthenticated: true,
  isLoading: false,
  loginWithRedirect: vi.fn(),
}));

vi.mock("@auth0/auth0-react", () => ({ useAuth0: () => auth }));

function renderAt(url: string, ui: React.ReactNode) {
  window.history.replaceState(null, "", url);
  return render(<RouterProvider>{ui}</RouterProvider>);
}

beforeEach(() => {
  auth.isAuthenticated = true;
  auth.loginWithRedirect = vi.fn();
  window.scrollTo = vi.fn();
});

describe("PricesPage", () => {
  it("searches prices without signing in and links each variety to the order form", async () => {
    auth.isAuthenticated = false;
    const api = fakeApi();
    renderAt("/", <PricesPage api={api} />);

    await userEvent.type(screen.getByLabelText(/dónde quieres recibir/i), "santiago");
    await userEvent.click(screen.getByRole("button", { name: "Ver precios" }));

    expect(await screen.findByRole("heading", { name: "Precios en Santiago" })).toBeInTheDocument();
    expect(api.prices).toHaveBeenCalledWith("santiago");
    expect(window.location.search).toBe("?ciudad=santiago");
    const link = screen.getByRole("link", { name: "Pedir Morada en Santiago" });
    expect(link).toHaveAttribute("href", "/pedidos/nuevo?ciudad=Santiago&variedad=morada");
  });

  it("shows the API message for an unknown city", async () => {
    const { ApiError } = await import("../api");
    const api = fakeApi({
      prices: vi.fn(async () => {
        throw new ApiError(404, "Ciudad no soportada. Prueba con Santiago.");
      }),
    });
    renderAt("/?ciudad=Gotham", <PricesPage api={api} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Ciudad no soportada");
  });
});

describe("NewOrderPage", () => {
  it("asks anonymous users to sign in and returns them to the form", async () => {
    auth.isAuthenticated = false;
    renderAt("/pedidos/nuevo?ciudad=Santiago", <NewOrderPage api={fakeApi()} />);

    await userEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(auth.loginWithRedirect).toHaveBeenCalledWith(
      expect.objectContaining({ appState: { returnTo: "/pedidos/nuevo?ciudad=Santiago" } }),
    );
  });

  it("shows the quote and creates the order with the canonical city", async () => {
    const created = { id: "ord_1" } as Order;
    const api = fakeApi({ createOrder: vi.fn(async () => created) });
    renderAt("/pedidos/nuevo?ciudad=santiago&variedad=morada", <NewOrderPage api={api} />);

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
    expect(window.location.pathname + window.location.search).toBe("/pedidos?nuevo=ord_1");
  });

  it("keeps the submit button disabled while the address is too short", async () => {
    renderAt("/pedidos/nuevo?ciudad=Santiago", <NewOrderPage api={fakeApi()} />);
    await screen.findByTestId("quote-total");
    await userEvent.type(screen.getByLabelText("Dirección de entrega"), "abc");
    expect(screen.getByRole("button", { name: /confirmar pedido/i })).toBeDisabled();
  });
});

describe("OrdersPage", () => {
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
    const api = fakeApi({
      listOrders: vi.fn(async () => [
        order("a", { client_id: "test-web-client", actor: null }),
        order("b", { client_id: "mcp-obo", actor: "https://chatgpt.com/oauth/client.json" }),
      ]),
    });
    renderAt("/pedidos", <OrdersPage api={api} />);

    const items = await screen.findAllByRole("listitem");
    expect(within(items[0]!).getByText("Sitio web")).toBeInTheDocument();
    expect(within(items[1]!).getByText("ChatGPT vía MCP")).toBeInTheDocument();
    expect(within(items[0]!).getByText("En camino")).toBeInTheDocument();
    expect(api.listOrders).toHaveBeenLastCalledWith(undefined);

    await userEvent.click(screen.getByRole("radio", { name: "Entregado" }));
    expect(api.listOrders).toHaveBeenLastCalledWith("delivered");
    expect(window.location.search).toBe("?estado=delivered");
  });
});
