<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import CityInput from "#lib/components/CityInput.svelte";
  import ErrorNotice from "#lib/components/ErrorNotice.svelte";
  import { formatClp, VARIETY_LABELS } from "#lib/format.ts";
  import { api } from "#lib/session.svelte.ts";
  import { SHIPPING_FEE_CLP } from "#lib/types.ts";

  const POPULAR_CITIES = ["Santiago", "Valparaíso", "Concepción", "Temuco", "Punta Arenas"];

  const VARIETY_NOTES: Record<string, string> = {
    escarola: "Hojas rizadas y crujientes",
    costina: "La clásica de la ensalada chilena",
    hidroponica: "Cultivada sin tierra, con raíz",
    morada: "Color intenso y sabor suave",
  };

  // The URL is the source of truth, so searches can be shared and bookmarked.
  let searched = $derived(page.url.searchParams.get("ciudad") ?? "");
  let city = $state(page.url.searchParams.get("ciudad") ?? "");
  let attempt = $state(0); // searching the same city again reloads it
  let prices = $derived.by(() => {
    attempt;
    return searched ? api.prices(searched) : undefined;
  });

  function search(target: string) {
    const trimmed = target.trim();
    if (!trimmed) return;
    city = trimmed;
    if (trimmed === searched) attempt++;
    else goto(`/?ciudad=${encodeURIComponent(trimmed)}`);
  }
</script>

<svelte:head>
  <title>Precios · comolechuga</title>
</svelte:head>

<section class="hero">
  <div class="hero-text">
    <p class="eyebrow">Despacho a todo Chile</p>
    <h1>Lechugas frescas, al precio de tu ciudad</h1>
    <p class="lead">
      Busca tu ciudad para ver los precios del día. No necesitas cuenta para cotizar; inicia sesión solo cuando
      quieras hacer un pedido.
    </p>
    <form
      class="search"
      role="search"
      onsubmit={(event) => {
        event.preventDefault();
        search(city);
      }}
    >
      <CityInput bind:value={city} label="¿Dónde quieres recibir tus lechugas?" required />
      <button type="submit" class="button button-primary button-large">Ver precios</button>
    </form>
    <div class="chips" aria-label="Ciudades frecuentes">
      {#each POPULAR_CITIES as name (name)}
        <button type="button" class="chip" onclick={() => search(name)}>{name}</button>
      {/each}
    </div>
  </div>
  <img class="hero-art" src="/hero.webp" width="480" height="480" alt="" fetchpriority="high" />
</section>

<section aria-live="polite" class="results">
  {#if prices}
    {#await prices}
      <p class="muted">Buscando precios en {searched}…</p>
    {:then result}
      <h2>Precios en {result.city}</h2>
      <p class="muted">Precio por unidad. El despacho tiene un costo fijo de {formatClp(SHIPPING_FEE_CLP)}.</p>
      <ul class="price-grid">
        {#each result.prices as { variety, unit_price } (variety)}
          <li class="card price-card variety-{variety}">
            <h3>{VARIETY_LABELS[variety]}</h3>
            <p class="muted">{VARIETY_NOTES[variety]}</p>
            <p class="price">{formatClp(unit_price)} <span class="unit">c/u</span></p>
            <a
              href="/pedidos/nuevo?ciudad={encodeURIComponent(result.city)}&variedad={variety}"
              class="button button-primary"
              aria-label="Pedir {VARIETY_LABELS[variety]} en {result.city}"
            >
              Pedir
            </a>
          </li>
        {/each}
      </ul>
    {:catch error}
      <ErrorNotice {error} />
    {/await}
  {/if}
</section>
