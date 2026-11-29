<script lang="ts" module>
  import { ApiError } from "#lib/api.ts";

  export function errorMessage(error: unknown): string {
    if (error instanceof ApiError) {
      if (error.status === 403) return "Tu sesión no tiene permiso para esta acción. Vuelve a iniciar sesión.";
      return error.message;
    }
    return "Ocurrió un error inesperado. Inténtalo de nuevo.";
  }
</script>

<script lang="ts">
  import { session } from "#lib/session.svelte.ts";

  /** Error banner; offers to sign in again when the session is no longer valid. */
  let { error }: { error: unknown } = $props();
  let needsLogin = $derived(error instanceof ApiError && (error.status === 401 || error.status === 403));
</script>

<div class="notice notice-error" role="alert">
  <p>{errorMessage(error)}</p>
  {#if needsLogin}
    <button type="button" class="button button-small" onclick={() => session.login()}>Iniciar sesión de nuevo</button>
  {/if}
</div>
