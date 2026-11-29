<script lang="ts">
  import { page } from "$app/state";
  import { session } from "#lib/session.svelte.ts";
  import "../app.css";

  let { children } = $props();

  $effect(() => {
    session.start();
  });

  const links = [
    { href: "/", label: "Precios" },
    { href: "/pedidos", label: "Mis pedidos" },
    { href: "/pedidos/nuevo", label: "Nuevo pedido", className: "nav-cta" },
  ];
</script>

<a href="#main" class="skip-link">Saltar al contenido</a>

<header class="site-header">
  <div class="container header-inner">
    <a href="/" class="brand" aria-label="comolechuga, inicio">
      <img src="/logo-64.png" srcset="/logo-64.png 1x, /logo-128.png 2x" width="36" height="36" alt="" />
      <span>comolechuga</span>
    </a>
    <nav aria-label="Principal" class="main-nav">
      {#each links as link (link.href)}
        <a href={link.href} class={link.className} aria-current={page.url.pathname === link.href ? "page" : undefined}>
          {link.label}
        </a>
      {/each}
    </nav>
    <div class="session">
      {#if session.isLoading}
        <span class="session-loading" aria-live="polite">Cargando…</span>
      {:else if session.user}
        <span class="user" title={session.user.email}>
          {#if session.user.picture}
            <img src={session.user.picture} alt="" width="28" height="28" referrerpolicy="no-referrer" />
          {/if}
          <span class="user-name">{session.user.given_name ?? session.user.name ?? session.user.email}</span>
        </span>
        <button type="button" class="button button-ghost" onclick={() => session.logout()}>Cerrar sesión</button>
      {:else}
        <button type="button" class="button button-primary" onclick={() => session.login()}>Iniciar sesión</button>
      {/if}
    </div>
  </div>
</header>

<main id="main" class="container" tabindex="-1">
  {@render children()}
</main>

<footer class="site-footer">
  <div class="container">
    <p>
      comolechuga.cl · Prueba de concepto: los precios y pedidos son ficticios. También puedes cotizar y pedir
      conversando con ChatGPT.
    </p>
  </div>
</footer>
