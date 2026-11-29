<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import ErrorNotice from "#lib/components/ErrorNotice.svelte";
  import OrderCard from "#lib/components/OrderCard.svelte";
  import RequireLogin from "#lib/components/RequireLogin.svelte";
  import { STATUS_LABELS } from "#lib/format.ts";
  import { api, session } from "#lib/session.svelte.ts";
  import { ORDER_STATUSES, type OrderStatus } from "#lib/types.ts";

  let status = $derived(ORDER_STATUSES.find((s) => s === page.url.searchParams.get("estado")));
  let createdId = $derived(page.url.searchParams.get("nuevo"));
  let refreshes = $state(0);
  let orders = $derived.by(() => {
    refreshes; // "Actualizar" loads the list again
    return session.isAuthenticated ? api.listOrders(status) : undefined;
  });

  function filter(next?: OrderStatus) {
    goto(next ? `/pedidos?estado=${next}` : "/pedidos", { replace: true, reset: false });
  }
</script>

<svelte:head>
  <title>Mis pedidos · comolechuga</title>
</svelte:head>

<div class="page-title">
  <h1>Mis pedidos</h1>
  <a href="/pedidos/nuevo" class="button button-primary">Nuevo pedido</a>
</div>

<RequireLogin
  title="Inicia sesión para ver tus pedidos"
  reason="Tus pedidos son privados. Aquí verás todos los que hiciste, ya sea en este sitio o conversando con ChatGPT."
>
  {#if createdId}
    <div class="notice notice-success" role="status">
      <p>¡Listo! Recibimos tu pedido. Lo verás avanzar de «Pendiente» a «En camino» y «Entregado».</p>
    </div>
  {/if}

  <div class="toolbar">
    <fieldset class="segmented">
      <legend class="visually-hidden">Filtrar por estado</legend>
      {#each [undefined, ...ORDER_STATUSES] as option (option ?? "all")}
        <label>
          <input type="radio" name="status" checked={status === option} onchange={() => filter(option)} />
          <span>{option ? STATUS_LABELS[option] : "Todos"}</span>
        </label>
      {/each}
    </fieldset>
    <button type="button" class="button button-ghost" onclick={() => refreshes++}>Actualizar</button>
  </div>

  <div aria-live="polite">
    {#await orders}
      <p class="muted">Cargando pedidos…</p>
    {:then list}
      {#if list && list.length > 0}
        <ul class="order-list">
          {#each list as order (order.id)}
            <OrderCard {order} highlighted={order.id === createdId} />
          {/each}
        </ul>
      {:else}
        <div class="card empty">
          <p>{status ? `No tienes pedidos con estado «${STATUS_LABELS[status]}».` : "Aún no tienes pedidos."}</p>
          <a href="/pedidos/nuevo" class="button button-primary">Hacer mi primer pedido</a>
        </div>
      {/if}
    {:catch error}
      <ErrorNotice {error} />
    {/await}
  </div>
</RequireLogin>
