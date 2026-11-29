import { Auth0Provider, useAuth0 } from "@auth0/auth0-react";
import { useMemo, type ReactNode } from "react";
import { ApiError, createApiClient, type ApiClient } from "./api";
import { AUTH0_SCOPE, config } from "./config";
import { useRouter } from "./router";

interface AppState {
  returnTo?: string;
}

/**
 * Auth0 login with authorization code + PKCE (handled by auth0-spa-js).
 *
 * Token storage: the token cache lives in localStorage together with a
 * rotating refresh token. The tenant uses its canonical *.auth0.com domain,
 * so silent authentication through a hidden iframe is a third-party cookie
 * request that modern browsers block; with an in-memory cache every page
 * reload would send the user back through the login page. Refresh token
 * rotation with reuse detection limits the damage of a stolen refresh
 * token, the page loads no third-party scripts, and a Content Security
 * Policy restricts where scripts and requests can go.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { navigate } = useRouter();
  return (
    <Auth0Provider
      domain={config.auth0Domain}
      clientId={config.auth0ClientId}
      authorizationParams={{
        redirect_uri: window.location.origin,
        audience: config.auth0Audience,
        scope: AUTH0_SCOPE,
      }}
      cacheLocation="localstorage"
      useRefreshTokens
      useRefreshTokensFallback
      onRedirectCallback={(appState?: AppState) => {
        navigate(appState?.returnTo ?? "/", { replace: true });
      }}
    >
      {children}
    </Auth0Provider>
  );
}

/** Errors from auth0-spa-js that mean "the user has to sign in again". */
const LOGIN_ERRORS = new Set(["login_required", "consent_required", "missing_refresh_token", "invalid_grant"]);

/** API client that attaches the user's access token to protected calls. */
export function useApi(): ApiClient {
  const { getAccessTokenSilently } = useAuth0();
  return useMemo(
    () =>
      createApiClient(config.apiBaseUrl, async () => {
        let token: string | undefined;
        try {
          token = await getAccessTokenSilently();
        } catch (error) {
          const code = (error as { error?: string }).error;
          if (code && LOGIN_ERRORS.has(code)) {
            throw new ApiError(401, "login_required", "Tu sesión expiró. Vuelve a iniciar sesión.");
          }
          throw error;
        }
        if (!token) throw new ApiError(401, "login_required", "Inicia sesión para continuar.");
        return token;
      }),
    [getAccessTokenSilently],
  );
}

/** Starts the Auth0 login and comes back to `returnTo` afterwards. */
export function useLogin() {
  const { loginWithRedirect } = useAuth0();
  const { pathname, search } = useRouter();
  return (options: { returnTo?: string; signup?: boolean } = {}) =>
    loginWithRedirect({
      appState: { returnTo: options.returnTo ?? pathname + search } satisfies AppState,
      authorizationParams: options.signup ? { screen_hint: "signup" } : undefined,
    });
}
