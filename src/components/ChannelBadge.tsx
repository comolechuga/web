import { config } from "../config";
import { describeChannel } from "../format";
import type { Order } from "../types";

/** Shows which channel created an order: this website, the API docs, or an AI assistant through the MCP. */
export function ChannelBadge({ createdBy }: { createdBy: Order["created_by"] }) {
  const info = describeChannel(createdBy, { web: config.auth0ClientId, apiDocs: config.apiDocsClientId });
  return (
    <span className={`badge channel channel-${info.channel}`} title={info.detail}>
      <span className="visually-hidden">Creado desde: </span>
      {info.label}
    </span>
  );
}
