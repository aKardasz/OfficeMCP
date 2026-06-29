type InitializeResult = {
  sessionId: string;
  raw: string;
};

const baseUrl = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const mcpUrl = `${baseUrl.replace(/\/$/, "")}/mcp`;
const bearerToken = process.env.SMOKE_BEARER_TOKEN;
const toolName = process.env.SMOKE_TOOL ?? "server_get_status";
const toolArgs = process.env.SMOKE_TOOL_ARGS ? JSON.parse(process.env.SMOKE_TOOL_ARGS) : {};

async function main(): Promise<void> {
  const initialized = await initializeSession();
  console.log("initialize ok");
  console.log(initialized.raw);

  const callResult = await callTool(initialized.sessionId, toolName, toolArgs);
  console.log("tool call ok");
  console.log(callResult);

  await closeSession(initialized.sessionId);
}

async function initializeSession(): Promise<InitializeResult> {
  const response = await fetch(mcpUrl, {
    method: "POST",
    headers: headers({
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json"
    }),
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: {
          name: "office-mcp-smoke",
          version: "0.1.0"
        }
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Initialize failed: ${response.status} ${response.statusText}\n${await response.text()}`);
  }

  const sessionId = response.headers.get("mcp-session-id");
  if (!sessionId) {
    throw new Error("Initialize response missing mcp-session-id header.");
  }

  return {
    sessionId,
    raw: await response.text()
  };
}

async function callTool(sessionId: string, name: string, args: Record<string, unknown>): Promise<string> {
  const response = await fetch(mcpUrl, {
    method: "POST",
    headers: headers({
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
      "Mcp-Session-Id": sessionId
    }),
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name,
        arguments: args
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Tool call failed: ${response.status} ${response.statusText}\n${await response.text()}`);
  }

  return await response.text();
}

async function closeSession(sessionId: string): Promise<void> {
  const response = await fetch(mcpUrl, {
    method: "DELETE",
    headers: headers({
      Accept: "application/json, text/event-stream",
      "Mcp-Session-Id": sessionId
    })
  });

  if (!response.ok) {
    throw new Error(`Close failed: ${response.status} ${response.statusText}\n${await response.text()}`);
  }
}

function headers(extra: Record<string, string>): Record<string, string> {
  return bearerToken
    ? {
        ...extra,
        Authorization: `Bearer ${bearerToken}`
      }
    : extra;
}

if (isDirectExecution()) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

function isDirectExecution(): boolean {
  const current = new URL(import.meta.url).pathname.replace(/\//g, "\\");
  const entry = process.argv[1]?.replace(/\//g, "\\");
  return Boolean(entry && current.endsWith(entry.split("\\").slice(-2).join("\\")));
}
