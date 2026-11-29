<script lang="ts">
  import { config } from "#lib/config.ts";
  import { describeChannel } from "#lib/format.ts";
  import type { Order } from "#lib/types.ts";

  /** Which channel created an order: this website, the API docs, or an AI assistant through the MCP. */
  let { createdBy }: { createdBy: Order["created_by"] } = $props();
  let info = $derived(describeChannel(createdBy, { web: config.auth0ClientId, apiDocs: config.apiDocsClientId }));
</script>

<span class="badge channel channel-{info.channel}" title={info.detail}>
  <span class="visually-hidden">Creado desde: </span>{info.label}
</span>
