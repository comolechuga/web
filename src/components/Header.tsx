import { useAuth0 } from "@auth0/auth0-react";
import { useLogin } from "../auth";
import { Link } from "../router";

export function Header() {
  const { isAuthenticated, isLoading, user, logout } = useAuth0();
  const login = useLogin();

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand" aria-label="comolechuga, inicio">
          <img src="/logo-64.png" srcSet="/logo-64.png 1x, /logo-128.png 2x" width="36" height="36" alt="" />
          <span>comolechuga</span>
        </Link>
        <nav aria-label="Principal" className="main-nav">
          <Link to="/">Precios</Link>
          <Link to="/pedidos">Mis pedidos</Link>
          <Link to="/pedidos/nuevo" className="nav-cta">
            Nuevo pedido
          </Link>
        </nav>
        <div className="session">
          {isLoading ? (
            <span className="session-loading" aria-live="polite">
              Cargando…
            </span>
          ) : isAuthenticated ? (
            <>
              <span className="user" title={user?.email}>
                {user?.picture ? <img src={user.picture} alt="" width="28" height="28" referrerPolicy="no-referrer" /> : null}
                <span className="user-name">{user?.given_name ?? user?.name ?? user?.email}</span>
              </span>
              <button
                type="button"
                className="button button-ghost"
                onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
              >
                Cerrar sesión
              </button>
            </>
          ) : (
            <button type="button" className="button button-primary" onClick={() => login()}>
              Iniciar sesión
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
