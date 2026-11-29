/**
 * The signed-in session and the API client that uses it.
 *
 * Login is Auth0's authorization code flow with PKCE, through Auth0's official
 * SPA library (`@auth0/auth0-spa-js`). There is no Svelte SDK, so this module
 * is the thin layer that the React and Vue SDKs would otherwise provide.
 *
 * Token storage: the token cache lives in localStorage together with a
 * rotating refresh token. The tenant uses its canonical *.auth0.com domain,
 * so silent authentication through a hidden iframe is a third-party cookie
 * request that modern browsers block; with an in-memory cache every page
 * reload would send the user back through the login page. Refresh token
 * rotation with reuse detection limits the damage of a stolen refresh token,
 * the page loads no third-party scripts, and a Content Security Policy
 * restricts where scripts and requests can go (vite.config.ts).
 */
import { createAuth0Client, type Auth0Client, type User } from "@auth0/auth0-spa-js";
import { goto } from "$app/navigation";
import { ApiError, createApiClient } from "./api";
import { AUTH0_SCOPE, config } from "./config";

interface AppState {
  returnTo?: string;
}

/** Errors from auth0-spa-js that mean "the user has to sign in again". */
const LOGIN_ERRORS = new Set(["login_required", "consent_required", "missing_refresh_token", "invalid_grant"]);

class Session {
  user = $state<User | undefined>();
  isLoading = $state(true);
  isAuthenticated = $derived(this.user !== undefined);
  #client: Promise<Auth0Client> | undefined;

  /** Creates the Auth0 client once, finishing a login redirect if there is one. */
  start(): Promise<Auth0Client> {
    this.#client ??= this.#start();
    return this.#client;
  }

  async #start(): Promise<Auth0Client> {
    const client = await createAuth0Client({
      domain: config.auth0Domain,
      clientId: config.auth0ClientId,
      authorizationParams: {
        redirect_uri: window.location.origin,
        audience: config.auth0Audience,
        scope: AUTH0_SCOPE,
      },
      cacheLocation: "localstorage",
      useRefreshTokens: true,
      useRefreshTokensFallback: true,
    });
    const params = new URLSearchParams(window.location.search);
    if (params.has("state") && (params.has("code") || params.has("error"))) {
      let returnTo = "/";
      try {
        const { appState } = await client.handleRedirectCallback<AppState>();
        returnTo = appState?.returnTo ?? "/";
      } catch (error) {
        console.error("Login failed", error);
      }
      await goto(returnTo, { replace: true });
    }
    this.user = await client.getUser();
    this.isLoading = false;
    return client;
  }

  /** Starts the Auth0 login and comes back to `returnTo` (default: this page). */
  async login(options: { returnTo?: string; signup?: boolean } = {}): Promise<void> {
    const client = await this.start();
    const here = window.location.pathname + window.location.search;
    await client.loginWithRedirect<AppState>({
      appState: { returnTo: options.returnTo ?? here },
      authorizationParams: options.signup ? { screen_hint: "signup" } : undefined,
    });
  }

  async logout(): Promise<void> {
    const client = await this.start();
    await client.logout({ logoutParams: { returnTo: window.location.origin } });
  }

  /** An access token for the API, or an ApiError(401) when the user must sign in. */
  async getToken(): Promise<string> {
    const client = await this.start();
    let token: string | undefined;
    try {
      token = await client.getTokenSilently();
    } catch (error) {
      const code = (error as { error?: string }).error;
      if (code && LOGIN_ERRORS.has(code)) {
        throw new ApiError(401, "Tu sesión expiró. Vuelve a iniciar sesión.");
      }
      throw error;
    }
    if (!token) throw new ApiError(401, "Inicia sesión para continuar.");
    return token;
  }
}

export const session = new Session();

export const api = createApiClient(config.apiBaseUrl, () => session.getToken());
