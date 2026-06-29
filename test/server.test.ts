import request from "supertest";
import { describe, expect, it } from "vitest";

import { createServerApp } from "../src/server.js";

describe("server", () => {
  it("returns health status", async () => {
    const app = createServerApp();
    const response = await request(app).get("/healthz");

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
  });

  it("returns auth diagnostics", async () => {
    const app = createServerApp();
    const response = await request(app).get("/diagnostics/auth");

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body).toHaveProperty("tokenMode");
    expect(response.body).toHaveProperty("requiredScopes");
    expect(Array.isArray(response.body.warnings)).toBe(true);
  });

  it("initializes an MCP session over streamable HTTP", async () => {
    const app = createServerApp();

    const response = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .send({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: {
            name: "test-client",
            version: "0.1.0"
          }
        }
      });

    expect(response.status).toBe(200);
    expect(response.text).toContain("\"name\":\"office-mcp-server\"");
    expect(response.headers["mcp-session-id"]).toBeTruthy();
  });

  it("closes an MCP session and rejects future use of that session id", async () => {
    const app = createServerApp();

    const init = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .send({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: {
            name: "test-client",
            version: "0.1.0"
          }
        }
      });

    const sessionId = init.headers["mcp-session-id"];
    expect(sessionId).toBeTruthy();

    const closed = await request(app)
      .delete("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Mcp-Session-Id", sessionId);

    expect(closed.status).toBe(200);

    const afterClose = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .set("Mcp-Session-Id", sessionId)
      .send({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/list",
        params: {}
      });

    expect(afterClose.status).toBe(404);
    expect(afterClose.body.error.message).toContain("Unknown MCP session id");
  });

  it("lists tools with annotations in the MCP initialize flow", async () => {
    const app = createServerApp();

    const init = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .send({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: {
            name: "test-client",
            version: "0.1.0"
          }
        }
      });

    const sessionId = init.headers["mcp-session-id"];
    const tools = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .set("Mcp-Session-Id", sessionId)
      .send({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/list",
        params: {}
      });

    expect(tools.status).toBe(200);
    expect(tools.text).toContain("mail_send_message");
    expect(tools.text).toContain("server_get_status");
    expect(tools.text).toContain("readOnlyHint");
  });

  it("calls the server_get_status tool without Graph credentials", async () => {
    const app = createServerApp();

    const init = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .send({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: {
            name: "test-client",
            version: "0.1.0"
          }
        }
      });

    const sessionId = init.headers["mcp-session-id"];
    const toolCall = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .set("Mcp-Session-Id", sessionId)
      .send({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "server_get_status",
          arguments: {}
        }
      });

    expect(toolCall.status).toBe(200);
    expect(toolCall.text).toContain("office-mcp-server");
    expect(toolCall.text).toContain("maxFileSizeBytes");
  });

  it("calls the server_get_auth_diagnostics tool without Graph credentials", async () => {
    const app = createServerApp();

    const init = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .send({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: {
            name: "test-client",
            version: "0.1.0"
          }
        }
      });

    const sessionId = init.headers["mcp-session-id"];
    const toolCall = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .set("Mcp-Session-Id", sessionId)
      .send({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "server_get_auth_diagnostics",
          arguments: {}
        }
      });

    expect(toolCall.status).toBe(200);
    expect(toolCall.text).toContain("warnings");
    expect(toolCall.text).toContain("tokenMode");
  });

  it("rejects unauthenticated MCP initialize when auth is enabled", async () => {
    const app = createServerApp({
      authEnabled: true,
      tokenVerifier: {
        verifyAccessToken: async (token) => ({
          token,
          clientId: "test-client",
          scopes: ["mcp:tools"],
          expiresAt: Math.floor(Date.now() / 1000) + 3600
        })
      }
    });

    const response = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .send({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: {
            name: "test-client",
            version: "0.1.0"
          }
        }
      });

    expect(response.status).toBe(401);
    expect(String(response.headers["www-authenticate"])).toContain("Bearer");
  });

  it("allows authenticated MCP initialize when auth is enabled", async () => {
    const app = createServerApp({
      authEnabled: true,
      tokenVerifier: {
        verifyAccessToken: async (token) => ({
          token,
          clientId: "test-client",
          scopes: ["mcp:tools"],
          expiresAt: Math.floor(Date.now() / 1000) + 3600
        })
      }
    });

    const response = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .set("Authorization", "Bearer fake-token")
      .send({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: {
            name: "test-client",
            version: "0.1.0"
          }
        }
      });

    expect(response.status).toBe(200);
    expect(response.headers["mcp-session-id"]).toBeTruthy();
  });

  it("includes resource metadata in auth challenge when auth is enabled", async () => {
    const app = createServerApp({
      authEnabled: true,
      tokenVerifier: {
        verifyAccessToken: async (token) => ({
          token,
          clientId: "test-client",
          scopes: ["mcp:tools"],
          expiresAt: Math.floor(Date.now() / 1000) + 3600
        })
      }
    });

    const response = await request(app)
      .post("/mcp")
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .send({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: {
            name: "test-client",
            version: "0.1.0"
          }
        }
      });

    expect(response.status).toBe(401);
    expect(String(response.headers["www-authenticate"])).toContain("resource_metadata=");
    expect(String(response.headers["www-authenticate"])).toContain("scope=");
  });

  it("serves protected resource metadata when auth is enabled", async () => {
    const app = createServerApp({
      authEnabled: true,
      tokenVerifier: {
        verifyAccessToken: async (token) => ({
          token,
          clientId: "test-client",
          scopes: ["mcp:tools"],
          expiresAt: Math.floor(Date.now() / 1000) + 3600
        })
      }
    });

    const response = await request(app).get("/.well-known/oauth-protected-resource/mcp");

    expect(response.status).toBe(200);
    expect(response.body.resource).toContain("/mcp");
    expect(response.body.scopes_supported).toContain("mcp:tools");
  });

  it("serves OAuth authorization server metadata when auth is enabled", async () => {
    const app = createServerApp({
      authEnabled: true,
      tokenVerifier: {
        verifyAccessToken: async (token) => ({
          token,
          clientId: "test-client",
          scopes: ["mcp:tools"],
          expiresAt: Math.floor(Date.now() / 1000) + 3600
        })
      }
    });

    const response = await request(app).get("/.well-known/oauth-authorization-server");

    expect(response.status).toBe(200);
    expect(response.body.issuer).toBeTruthy();
    expect(response.body.authorization_endpoint).toBeTruthy();
    expect(response.body.token_endpoint).toBeTruthy();
  });
});
