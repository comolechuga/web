<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import CityInput from "#lib/components/CityInput.svelte";
  import ErrorNotice from "#lib/components/ErrorNotice.svelte";
  import RequireLogin from "#lib/components/RequireLogin.svelte";
  import { formatClp, quoteOrder, VARIETY_LABELS } from "#lib/format.ts";
  import { api } from "#lib/session.svelte.ts";
  import { MAX_QUANTITY, MIN_QUANTITY, VARIETIES, type Prices, type Variety } from "#lib/types.ts";

  const id = $props.id();
  const params = page.url.searchParams;

  let city = $state(params.get("ciudad") ?? "");
  let variety = $state<Variety>(VARIETIES.find((v) => v === params.get("variedad")) ?? "costina");
  let quantity = $state<number | null>(3);
  let address = $state("");

  // Quoting: `pricing` drives the loading and error messages, `prices` the form.
  let pricing = $state<Promise<Prices>>();
  let prices = $state<Prices>();
  let quotedCity = $state("");

  function quote() {
    const target = city.trim();
    if (!target || target === quotedCity) return;
    quotedCity = target;
    prices = undefined;
    pricing = api.prices(target).then((result) => (prices = result));
  }

  // Arriving from the prices page: quote the city in the URL right away.
  quote();

  let unitPrice = $derived(prices?.prices.find((entry) => entry.variety === variety)?.unit_price);
  let validQuantity = $derived(
    quantity !== null && Number.isInteger(quantity) && quantity >= MIN_QUANTITY && quantity <= MAX_QUANTITY,
  );
  let total = $derived(unitPrice !== undefined && validQuantity ? quoteOrder(unitPrice, quantity!) : undefined);
  let trimmedAddress = $derived(address.trim());
  let validAddress = $derived(trimmedAddress.length >= 5 && trimmedAddress.length <= 200);

  let submission = $state<Promise<unknown>>();
  let submitting = $state(false);
  let canSubmit = $derived(!!total && validAddress && !submitting);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!canSubmit || !prices) return;
    submitting = true;
    const request = api.createOrder({ city: prices.city, variety, quantity: quantity!, address: trimmedAddress });
    submission = request;
    try {
      const order = await request;
      await goto(`/pedidos?nuevo=${encodeURIComponent(order.id)}`);
    } catch {
      submitting = false; // the error is shown from `submission`
    }
  }
</script>

<svelte:head>
  <title>Nuevo pedido · comolechuga</title>
</svelte:head>

<div class="page-title">
  <h1>Nuevo pedido</h1>
</div>

<RequireLogin
  title="Inicia sesión para hacer tu pedido"
  reason="Puedes cotizar sin cuenta en la página de precios. Para confirmar un pedido necesitamos saber quién eres."
>
  <form class="order-form" onsubmit={submit} novalidate>
    <div class="card form-card">
      <CityInput bind:value={city} label="Ciudad de despacho" required onblur={quote} />
      {#if city.trim() && city.trim() !== quotedCity}
        <button type="button" class="button button-small button-ghost" onclick={quote}>
          Cotizar en {city.trim()}
        </button>
      {/if}
      {#await pricing}
        <p class="muted">Consultando precios…</p>
      {:catch error}
        <ErrorNotice {error} />
      {/await}

      <fieldset class="field">
        <legend>Variedad</legend>
        <div class="variety-options">
          {#each VARIETIES as option (option)}
            {@const price = prices?.prices.find((entry) => entry.variety === option)?.unit_price}
            <label class="variety-option variety-{option}">
              <input type="radio" name="variety" value={option} bind:group={variety} />
              <span class="variety-name">{VARIETY_LABELS[option]}</span>
              <span class="variety-price">{price !== undefined ? formatClp(price) : "—"}</span>
            </label>
          {/each}
        </div>
      </fieldset>

      <div class="field">
        <label for="{id}-quantity">Cantidad (unidades)</label>
        <input
          id="{id}-quantity"
          name="quantity"
          type="number"
          inputmode="numeric"
          min={MIN_QUANTITY}
          max={MAX_QUANTITY}
          step="1"
          bind:value={quantity}
          aria-invalid={!validQuantity}
          aria-describedby="{id}-quantity-hint"
        />
        <p id="{id}-quantity-hint" class={["hint", !validQuantity && "hint-error"]}>
          Entre {MIN_QUANTITY} y {MAX_QUANTITY} unidades.
        </p>
      </div>

      <div class="field">
        <label for="{id}-address">Dirección de entrega</label>
        <textarea
          id="{id}-address"
          name="address"
          autocomplete="street-address"
          rows="2"
          maxlength="200"
          placeholder="Calle, número, depto. y comuna"
          bind:value={address}
          aria-invalid={address.length > 0 && !validAddress}
          aria-describedby="{id}-address-hint"
        ></textarea>
        <p id="{id}-address-hint" class={["hint", address.length > 0 && !validAddress && "hint-error"]}>
          Entre 5 y 200 caracteres.
        </p>
      </div>
    </div>

    <aside class="card summary" aria-labelledby="{id}-summary" aria-live="polite">
      <h2 id="{id}-summary">Resumen</h2>
      {#if total && prices}
        <dl class="quote">
          <div>
            <dt>{total.quantity} × {VARIETY_LABELS[variety]} ({formatClp(total.unitPrice)} c/u)</dt>
            <dd>{formatClp(total.subtotal)}</dd>
          </div>
          <div>
            <dt>Despacho a {prices.city}</dt>
            <dd>{formatClp(total.shippingFee)}</dd>
          </div>
          <div class="quote-total">
            <dt>Total</dt>
            <dd data-testid="quote-total">{formatClp(total.total)}</dd>
          </div>
        </dl>
      {:else}
        <p class="muted">Elige una ciudad, una variedad y la cantidad para ver el total.</p>
      {/if}
      {#await submission catch error}
        <ErrorNotice {error} />
      {/await}
      <button type="submit" class="button button-primary button-large button-block" disabled={!canSubmit}>
        {#if submitting}
          Enviando pedido…
        {:else if total}
          Confirmar pedido por {formatClp(total.total)}
        {:else}
          Confirmar pedido
        {/if}
      </button>
      <p class="hint">Los precios son ficticios: esta es una prueba de concepto.</p>
    </aside>
  </form>
</RequireLogin>
