import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { ApiClient } from "../api";
import { CityInput } from "../components/CityInput";
import { ErrorNotice } from "../components/ErrorNotice";
import { formatClp, VARIETY_LABELS } from "../format";
import { Link, useRouter } from "../router";
import type { Prices } from "../types";

const POPULAR_CITIES = ["Santiago", "Valparaíso", "Concepción", "Temuco", "Punta Arenas"];

const VARIETY_NOTES: Record<string, string> = {
  escarola: "Hojas rizadas y crujientes",
  costina: "La clásica de la ensalada chilena",
  hidroponica: "Cultivada sin tierra, con raíz",
  morada: "Color intenso y sabor suave",
};

type State =
  | { kind: "idle" }
  | { kind: "loading"; city: string }
  | { kind: "done"; prices: Prices }
  | { kind: "error"; error: unknown };

/** Public price search, the "search flights" of the airline analogy. */
export function PricesPage({ api }: { api: ApiClient }) {
  const { search, navigate } = useRouter();
  const cityParam = new URLSearchParams(search).get("ciudad") ?? "";
  const [city, setCity] = useState(cityParam);
  const [state, setState] = useState<State>({ kind: "idle" });

  const load = useCallback(
    async (target: string) => {
      setState({ kind: "loading", city: target });
      try {
        setState({ kind: "done", prices: await api.prices(target) });
      } catch (error) {
        setState({ kind: "error", error });
      }
    },
    [api],
  );

  // The URL is the source of truth, so searches can be shared and bookmarked.
  useEffect(() => {
    if (cityParam) {
      setCity(cityParam);
      void load(cityParam);
    } else {
      setState({ kind: "idle" });
    }
  }, [cityParam, load]);

  function searchCity(target: string) {
    const trimmed = target.trim();
    if (!trimmed) return;
    const to = `/?ciudad=${encodeURIComponent(trimmed)}`;
    if (trimmed === cityParam) void load(trimmed);
    else navigate(to);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    searchCity(city);
  }

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">Despacho a todo Chile</p>
          <h1>Lechugas frescas, al precio de tu ciudad</h1>
          <p className="lead">
            Busca tu ciudad para ver los precios del día. No necesitas cuenta para cotizar; inicia sesión solo
            cuando quieras hacer un pedido.
          </p>
          <form className="search" role="search" onSubmit={onSubmit}>
            <CityInput api={api} value={city} onChange={setCity} label="¿Dónde quieres recibir tus lechugas?" required />
            <button type="submit" className="button button-primary button-large">
              Ver precios
            </button>
          </form>
          <div className="chips" aria-label="Ciudades frecuentes">
            {POPULAR_CITIES.map((name) => (
              <button key={name} type="button" className="chip" onClick={() => searchCity(name)}>
                {name}
              </button>
            ))}
          </div>
        </div>
        <img className="hero-art" src="/hero.webp" width="480" height="480" alt="" fetchPriority="high" />
      </section>

      <section aria-live="polite" aria-busy={state.kind === "loading"} className="results">
        {state.kind === "loading" ? <p className="muted">Buscando precios en {state.city}…</p> : null}
        {state.kind === "error" ? <ErrorNotice error={state.error} /> : null}
        {state.kind === "done" ? <PriceResults prices={state.prices} /> : null}
      </section>
    </>
  );
}

function PriceResults({ prices }: { prices: Prices }) {
  return (
    <>
      <h2>Precios en {prices.city}</h2>
      <p className="muted">Precio por unidad. El despacho tiene un costo fijo de {formatClp(2990)}.</p>
      <ul className="price-grid">
        {prices.prices.map(({ variety, unitPrice }) => (
          <li key={variety} className={`card price-card variety-${variety}`}>
            <h3>{VARIETY_LABELS[variety]}</h3>
            <p className="muted">{VARIETY_NOTES[variety]}</p>
            <p className="price">
              {formatClp(unitPrice)} <span className="unit">c/u</span>
            </p>
            <Link
              to={`/pedidos/nuevo?ciudad=${encodeURIComponent(prices.city)}&variedad=${variety}`}
              className="button button-primary"
              aria-label={`Pedir ${VARIETY_LABELS[variety]} en ${prices.city}`}
            >
              Pedir
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
