import { config } from "../config";
import { describeChannel } from "../format";
import type { Order } from "../types";

/** Shows which channel created an order: this website or an AI assistant through the MCP. */
export function ChannelBadge({ createdBy }: { createdBy: Order["created_by"] }) {
  const info = describeChannel(createdBy, config.auth0ClientId);
  return (
    <span className={`badge channel channel-${info.channel}`} title={info.detail}>
      <span className="visually-hidden">Creado desde: </span>
      {info.label}
    </span>
  );
}
