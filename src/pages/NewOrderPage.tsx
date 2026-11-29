import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import type { ApiClient } from "../api";
import { CityInput } from "../components/CityInput";
import { ErrorNotice } from "../components/ErrorNotice";
import { RequireLogin } from "../components/RequireLogin";
import { formatClp, quoteOrder, VARIETY_LABELS } from "../format";
import { useRouter } from "../router";
import { MAX_QUANTITY, MIN_QUANTITY, VARIETIES, type Prices, type Variety } from "../types";

/** "Book a flight": create an order after reviewing the quote. */
export function NewOrderPage({ api }: { api: ApiClient }) {
  return (
    <>
      <div className="page-title">
        <h1>Nuevo pedido</h1>
      </div>
      <RequireLogin
        title="Inicia sesión para hacer tu pedido"
        reason="Puedes cotizar sin cuenta en la página de precios. Para confirmar un pedido necesitamos saber quién eres."
      >
        <OrderForm api={api} />
      </RequireLogin>
    </>
  );
}

function parseVariety(value: string | null): Variety {
  return VARIETIES.find((variety) => variety === value) ?? "costina";
}

type PriceState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; prices: Prices }
  | { kind: "error"; error: unknown };

export function OrderForm({ api }: { api: ApiClient }) {
  const id = useId();
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);
  const [city, setCity] = useState(params.get("ciudad") ?? "");
  const [variety, setVariety] = useState<Variety>(parseVariety(params.get("variedad")));
  const [quantity, setQuantity] = useState(3);
  const [address, setAddress] = useState("");
  const [priceState, setPriceState] = useState<PriceState>({ kind: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<unknown>(null);

  const loadPrices = useCallback(
    async (target: string) => {
      if (!target.trim()) {
        setPriceState({ kind: "idle" });
        return;
      }
      setPriceState({ kind: "loading" });
      try {
        setPriceState({ kind: "done", prices: await api.prices(target) });
      } catch (error) {
        setPriceState({ kind: "error", error });
      }
    },
    [api],
  );

  // Quote the city from the URL once, when arriving from the prices page
  // (city is intentionally read only on mount).
  useEffect(() => {
    if (city) void loadPrices(city);
  }, [loadPrices]);

  const prices = priceState.kind === "done" ? priceState.prices : undefined;
  const unitPrice = prices?.prices.find((entry) => entry.variety === variety)?.unitPrice;
  const validQuantity = Number.isInteger(quantity) && quantity >= MIN_QUANTITY && quantity <= MAX_QUANTITY;
  const quote = unitPrice !== undefined && validQuantity ? quoteOrder(unitPrice, quantity) : undefined;
  const trimmedAddress = address.trim();
  const validAddress = trimmedAddress.length >= 5 && trimmedAddress.length <= 200;
  const canSubmit = !!quote && validAddress && !submitting;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSubmit || !prices) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const order = await api.createOrder({ city: prices.city, variety, quantity, address: trimmedAddress });
      navigate(`/pedidos?nuevo=${encodeURIComponent(order.id)}`);
    } catch (error) {
      setSubmitError(error);
      setSubmitting(false);
    }
  }

  return (
    <form className="order-form" onSubmit={onSubmit} noValidate>
      <div className="card form-card">
        <CityInput
          api={api}
          value={city}
          onChange={(value) => {
            setCity(value);
            setPriceState({ kind: "idle" });
          }}
          onBlur={() => {
            if (priceState.kind === "idle") void loadPrices(city);
          }}
          label="Ciudad de despacho"
          required
        />
        {priceState.kind === "idle" && city.trim() ? (
          <button type="button" className="button button-small button-ghost" onClick={() => void loadPrices(city)}>
            Cotizar en {city.trim()}
          </button>
        ) : null}
        {priceState.kind === "loading" ? <p className="muted">Consultando precios…</p> : null}
        {priceState.kind === "error" ? <ErrorNotice error={priceState.error} /> : null}

        <fieldset className="field">
          <legend>Variedad</legend>
          <div className="variety-options">
            {VARIETIES.map((option) => {
              const price = prices?.prices.find((entry) => entry.variety === option)?.unitPrice;
              return (
                <label key={option} className={`variety-option variety-${option}`}>
                  <input
                    type="radio"
                    name="variety"
                    value={option}
                    checked={variety === option}
                    onChange={() => setVariety(option)}
                  />
                  <span className="variety-name">{VARIETY_LABELS[option]}</span>
                  <span className="variety-price">{price !== undefined ? formatClp(price) : "—"}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="field">
          <label htmlFor={`${id}-quantity`}>Cantidad (unidades)</label>
          <input
            id={`${id}-quantity`}
            name="quantity"
            type="number"
            inputMode="numeric"
            min={MIN_QUANTITY}
            max={MAX_QUANTITY}
            step={1}
            value={Number.isNaN(quantity) ? "" : quantity}
            aria-invalid={!validQuantity}
            aria-describedby={`${id}-quantity-hint`}
            onChange={(event) => setQuantity(event.target.valueAsNumber)}
          />
          <p id={`${id}-quantity-hint`} className={validQuantity ? "hint" : "hint hint-error"}>
            Entre {MIN_QUANTITY} y {MAX_QUANTITY} unidades.
          </p>
        </div>

        <div className="field">
          <label htmlFor={`${id}-address`}>Dirección de entrega</label>
          <textarea
            id={`${id}-address`}
            name="address"
            autoComplete="street-address"
            rows={2}
            maxLength={200}
            placeholder="Calle, número, depto. y comuna"
            value={address}
            aria-invalid={address.length > 0 && !validAddress}
            aria-describedby={`${id}-address-hint`}
            onChange={(event) => setAddress(event.target.value)}
          />
          <p id={`${id}-address-hint`} className={address.length > 0 && !validAddress ? "hint hint-error" : "hint"}>
            Entre 5 y 200 caracteres.
          </p>
        </div>
      </div>

      <aside className="card summary" aria-labelledby={`${id}-summary`} aria-live="polite">
        <h2 id={`${id}-summary`}>Resumen</h2>
        {quote && prices ? (
          <dl className="quote">
            <div>
              <dt>
                {quote.quantity} × {VARIETY_LABELS[variety]} ({formatClp(quote.unitPrice)} c/u)
              </dt>
              <dd>{formatClp(quote.subtotal)}</dd>
            </div>
            <div>
              <dt>Despacho a {prices.city}</dt>
              <dd>{formatClp(quote.shippingFee)}</dd>
            </div>
            <div className="quote-total">
              <dt>Total</dt>
              <dd data-testid="quote-total">{formatClp(quote.total)}</dd>
            </div>
          </dl>
        ) : (
          <p className="muted">Elige una ciudad, una variedad y la cantidad para ver el total.</p>
        )}
        {submitError ? <ErrorNotice error={submitError} /> : null}
        <button type="submit" className="button button-primary button-large button-block" disabled={!canSubmit}>
          {submitting ? "Enviando pedido…" : quote ? `Confirmar pedido por ${formatClp(quote.total)}` : "Confirmar pedido"}
        </button>
        <p className="hint">Los precios son ficticios: esta es una prueba de concepto.</p>
      </aside>
    </form>
  );
}
