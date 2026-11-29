<script lang="ts">
  import { api } from "#lib/session.svelte.ts";

  /** City text field with suggestions from GET /v1/cities. The API resolves accents and case. */
  let {
    value = $bindable(""),
    label = "Ciudad",
    required = false,
    oninput,
    onblur,
  }: {
    value?: string;
    label?: string;
    required?: boolean;
    oninput?: () => void;
    onblur?: () => void;
  } = $props();

  const id = $props.id();
  // Suggestions are optional: the field still works without them.
  const cities = api.cities().catch(() => []);
</script>

<div class="field">
  <label for="{id}-city">{label}</label>
  <input
    id="{id}-city"
    name="city"
    list="{id}-cities"
    autocomplete="address-level2"
    placeholder="Ej.: Santiago, Valparaíso, Temuco"
    {required}
    bind:value
    {oninput}
    {onblur}
  />
  <datalist id="{id}-cities">
    {#await cities then list}
      {#each list as city (city)}
        <option value={city}></option>
      {/each}
    {/await}
  </datalist>
</div>
