<script lang="ts">
  import type { Snippet } from "svelte";
  import { session } from "#lib/session.svelte.ts";

  /** Renders children only for signed-in users; otherwise explains why to sign in. */
  let { title, reason, children }: { title: string; reason: string; children: Snippet } = $props();
</script>

{#if session.isLoading}
  <p class="muted" role="status">Verificando tu sesión…</p>
{:else if session.isAuthenticated}
  {@render children()}
{:else}
  <section class="card login-card" aria-labelledby="login-title">
    <img src="/logo-128.png" width="64" height="64" alt="" />
    <h2 id="login-title">{title}</h2>
    <p>{reason}</p>
    <div class="actions">
      <button type="button" class="button button-primary" onclick={() => session.login()}>Iniciar sesión</button>
      <button type="button" class="button button-ghost" onclick={() => session.login({ signup: true })}>
        Crear cuenta
      </button>
    </div>
  </section>
{/if}
