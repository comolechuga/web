import { describe, expect, it } from "vitest";
import { describeChannel, formatClp, quoteOrder } from "./format";

describe("quoteOrder", () => {
  it("adds the fixed shipping fee to unit price times quantity", () => {
    expect(quoteOrder(1290, 3)).toEqual({
      unitPrice: 1290,
      quantity: 3,
      subtotal: 3870,
      shippingFee: 2990,
      total: 6860,
    });
  });
});

describe("formatClp", () => {
  it("formats Chilean pesos without decimals", () => {
    expect(formatClp(6860).replace(/\s/g, " ")).toBe("$6.860");
  });
});

describe("describeChannel", () => {
  const web = "web-client";

  it("recognises orders created by this website", () => {
    expect(describeChannel({ clientId: web }, web)).toMatchObject({ channel: "web", label: "Sitio web" });
  });

  it("recognises orders created by ChatGPT through the MCP", () => {
    const info = describeChannel({ clientId: "mcp-obo", actor: "https://chatgpt.com/oauth/client.json" }, web);
    expect(info).toMatchObject({ channel: "chatgpt", label: "ChatGPT vía MCP" });
  });

  it("treats any other actor as an AI assistant through the MCP", () => {
    expect(describeChannel({ clientId: "mcp-obo", actor: "abc123" }, web).channel).toBe("agent");
  });

  it("labels unknown clients and missing data", () => {
    expect(describeChannel({ clientId: "someone-else" }, web).channel).toBe("other");
    expect(describeChannel(undefined, web).channel).toBe("unknown");
  });
});
