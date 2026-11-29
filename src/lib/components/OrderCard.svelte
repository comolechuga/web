<script lang="ts">
  import { formatClp, formatDateTime, STATUS_LABELS, VARIETY_LABELS } from "#lib/format.ts";
  import type { Order } from "#lib/types.ts";
  import ChannelBadge from "./ChannelBadge.svelte";

  let { order, highlighted = false }: { order: Order; highlighted?: boolean } = $props();
</script>

<li class={["card order-card", highlighted && "highlighted"]}>
  <div class="order-head">
    <h2>{order.quantity} × {VARIETY_LABELS[order.variety]} <span class="muted">· {order.city}</span></h2>
    <span class="badge status status-{order.status}">{STATUS_LABELS[order.status]}</span>
  </div>
  <dl class="order-details">
    <div>
      <dt>Total</dt>
      <dd class="strong">{formatClp(order.total)}</dd>
    </div>
    <div>
      <dt>Dirección</dt>
      <dd>{order.address}</dd>
    </div>
    <div>
      <dt>Fecha</dt>
      <dd><time datetime={order.created_at}>{formatDateTime(order.created_at)}</time></dd>
    </div>
    <div>
      <dt>Canal</dt>
      <dd><ChannelBadge createdBy={order.created_by} /></dd>
    </div>
  </dl>
  <p class="order-id muted">Pedido {order.id}</p>
</li>
