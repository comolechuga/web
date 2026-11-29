import { useAuth0 } from "@auth0/auth0-react";
import type { ReactNode } from "react";
import { useLogin } from "../auth";

/** Renders children only for signed-in users; otherwise explains why to sign in. */
export function RequireLogin({ title, reason, children }: { title: string; reason: string; children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth0();
  const login = useLogin();

  if (isLoading) {
    return (
      <p className="muted" role="status">
        Verificando tu sesión…
      </p>
    );
  }
  if (isAuthenticated) return <>{children}</>;

  return (
    <section className="card login-card" aria-labelledby="login-title">
      <img src="/logo-128.png" width="64" height="64" alt="" />
      <h2 id="login-title">{title}</h2>
      <p>{reason}</p>
      <div className="actions">
        <button type="button" className="button button-primary" onClick={() => login()}>
          Iniciar sesión
        </button>
        <button type="button" className="button button-ghost" onClick={() => login({ signup: true })}>
          Crear cuenta
        </button>
      </div>
    </section>
  );
}
