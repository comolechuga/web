import { useCallback, useEffect, useState } from "react";
import type { ApiClient } from "../api";
import { ChannelBadge } from "../components/ChannelBadge";
import { ErrorNotice } from "../components/ErrorNotice";
import { RequireLogin } from "../components/RequireLogin";
import { formatClp, formatDateTime, STATUS_LABELS, VARIETY_LABELS } from "../format";
import { Link, useRouter } from "../router";
import { ORDER_STATUSES, type Order, type OrderStatus } from "../types";

/** "My bookings": the signed-in user's orders, from every channel. */
export function OrdersPage({ api }: { api: ApiClient }) {
  return (
    <>
      <div className="page-title">
        <h1>Mis pedidos</h1>
        <Link to="/pedidos/nuevo" className="button button-primary">
          Nuevo pedido
        </Link>
      </div>
      <RequireLogin
        title="Inicia sesión para ver tus pedidos"
        reason="Tus pedidos son privados. Aquí verás todos los que hiciste, ya sea en este sitio o conversando con ChatGPT."
      >
        <OrderList api={api} />
      </RequireLogin>
    </>
  );
}

function parseStatus(value: string | null): OrderStatus | undefined {
  return ORDER_STATUSES.find((status) => status === value);
}

type State = { kind: "loading" } | { kind: "done"; orders: Order[] } | { kind: "error"; error: unknown };

function OrderList({ api }: { api: ApiClient }) {
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);
  const status = parseStatus(params.get("estado"));
  const createdId = params.get("nuevo");
  const [state, setState] = useState<State>({ kind: "loading" });

  const load = useCallback(async () => {
    setState({ kind: "loading" });
    try {
      setState({ kind: "done", orders: await api.listOrders(status) });
    } catch (error) {
      setState({ kind: "error", error });
    }
  }, [api, status]);

  useEffect(() => {
    void load();
  }, [load]);

  function setFilter(next?: OrderStatus) {
    navigate(next ? `/pedidos?estado=${next}` : "/pedidos", { replace: true });
  }

  return (
    <>
      {createdId ? (
        <div className="notice notice-success" role="status">
          <p>¡Listo! Recibimos tu pedido. Lo verás avanzar de «Pendiente» a «En camino» y «Entregado».</p>
        </div>
      ) : null}

      <div className="toolbar">
        <fieldset className="segmented">
          <legend className="visually-hidden">Filtrar por estado</legend>
          {[undefined, ...ORDER_STATUSES].map((option) => (
            <label key={option ?? "all"}>
              <input
                type="radio"
                name="status"
                checked={status === option}
                onChange={() => setFilter(option)}
              />
              <span>{option ? STATUS_LABELS[option] : "Todos"}</span>
            </label>
          ))}
        </fieldset>
        <button type="button" className="button button-ghost" onClick={() => void load()}>
          Actualizar
        </button>
      </div>

      <div aria-live="polite" aria-busy={state.kind === "loading"}>
        {state.kind === "loading" ? <p className="muted">Cargando pedidos…</p> : null}
        {state.kind === "error" ? <ErrorNotice error={state.error} /> : null}
        {state.kind === "done" && state.orders.length === 0 ? (
          <div className="card empty">
            <p>{status ? `No tienes pedidos con estado «${STATUS_LABELS[status]}».` : "Aún no tienes pedidos."}</p>
            <Link to="/pedidos/nuevo" className="button button-primary">
              Hacer mi primer pedido
            </Link>
          </div>
        ) : null}
        {state.kind === "done" && state.orders.length > 0 ? (
          <ul className="order-list">
            {state.orders.map((order) => (
              <OrderCard key={order.id} order={order} highlighted={order.id === createdId} />
            ))}
          </ul>
        ) : null}
      </div>
    </>
  );
}

export function OrderCard({ order, highlighted = false }: { order: Order; highlighted?: boolean }) {
  return (
    <li className={`card order-card${highlighted ? " highlighted" : ""}`}>
      <div className="order-head">
        <h2>
          {order.quantity} × {VARIETY_LABELS[order.variety]} <span className="muted">· {order.city}</span>
        </h2>
        <span className={`badge status status-${order.status}`}>{STATUS_LABELS[order.status]}</span>
      </div>
      <dl className="order-details">
        <div>
          <dt>Total</dt>
          <dd className="strong">{formatClp(order.total)}</dd>
        </div>
        <div>
          <dt>Dirección</dt>
          <dd>{order.address}</dd>
        </div>
        <div>
          <dt>Fecha</dt>
          <dd>
            <time dateTime={order.createdAt}>{formatDateTime(order.createdAt)}</time>
          </dd>
        </div>
        <div>
          <dt>Canal</dt>
          <dd>
            <ChannelBadge createdBy={order.createdBy} />
          </dd>
        </div>
      </dl>
      <p className="order-id muted">Pedido {order.id}</p>
    </li>
  );
}
