import { ApiError } from "../api";
import { useLogin } from "../auth";

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return "Tu sesión no tiene permiso para esta acción. Vuelve a iniciar sesión.";
    return error.message;
  }
  return "Ocurrió un error inesperado. Inténtalo de nuevo.";
}

/** Error banner; offers to sign in again when the session is no longer valid. */
export function ErrorNotice({ error }: { error: unknown }) {
  const login = useLogin();
  const needsLogin = error instanceof ApiError && (error.status === 401 || error.status === 403);
  return (
    <div className="notice notice-error" role="alert">
      <p>{errorMessage(error)}</p>
      {needsLogin ? (
        <button type="button" className="button button-small" onClick={() => login()}>
          Iniciar sesión de nuevo
        </button>
      ) : null}
    </div>
  );
}
