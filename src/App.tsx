import { useEffect } from "react";
import { useApi } from "./auth";
import { Header } from "./components/Header";
import { NewOrderPage } from "./pages/NewOrderPage";
import { OrdersPage } from "./pages/OrdersPage";
import { PricesPage } from "./pages/PricesPage";
import { Link, useRouter } from "./router";

const TITLES: Record<string, string> = {
  "/": "Precios",
  "/pedidos": "Mis pedidos",
  "/pedidos/nuevo": "Nuevo pedido",
};

export function App() {
  const api = useApi();
  const { pathname } = useRouter();
  const path = pathname.replace(/\/+$/, "") || "/";

  useEffect(() => {
    document.title = `${TITLES[path] ?? "Página no encontrada"} · comolechuga`;
  }, [path]);

  let page;
  if (path === "/") page = <PricesPage api={api} />;
  else if (path === "/pedidos") page = <OrdersPage api={api} />;
  else if (path === "/pedidos/nuevo") page = <NewOrderPage api={api} />;
  else page = <NotFound />;

  return (
    <>
      <a href="#main" className="skip-link">
        Saltar al contenido
      </a>
      <Header />
      <main id="main" className="container" tabIndex={-1}>
        {page}
      </main>
      <footer className="site-footer">
        <div className="container">
          <p>
            comolechuga.cl · Prueba de concepto: los precios y pedidos son ficticios. También puedes cotizar y pedir
            conversando con ChatGPT.
          </p>
        </div>
      </footer>
    </>
  );
}

function NotFound() {
  return (
    <section className="card empty">
      <h1>No encontramos esta página</h1>
      <p>Puede que el enlace esté incompleto.</p>
      <Link to="/" className="button button-primary">
        Ver precios
      </Link>
    </section>
  );
}
