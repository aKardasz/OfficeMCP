import { randomUUID } from "node:crypto";

import cors from "cors";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import {
  getOAuthProtectedResourceMetadataUrl,
  mcpAuthMetadataRouter
} from "@modelcontextprotocol/sdk/server/auth/router.js";
import { requireBearerAuth } from "@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import type { Request, Response } from "express";
import type { OAuthTokenVerifier } from "@modelcontextprotocol/sdk/server/auth/provider.js";

import { buildOAuthMetadata, getAuthDiagnostics, getGraphAccessToken, verifyBearerToken } from "./auth.js";
import { config } from "./config.js";
import { registerOfficeTools } from "./tools.js";

type SessionRecord = {
  transport: StreamableHTTPServerTransport;
  server: McpServer;
  graphAccessToken?: string;
  closing?: boolean;
};

type CreateServerAppOptions = {
  authEnabled?: boolean;
  tokenVerifier?: OAuthTokenVerifier;
};

export function createServerApp(options: CreateServerAppOptions = {}) {
  const authEnabled = options.authEnabled ?? config.AUTH_ENABLED;
  const app = createMcpExpressApp({
    host: config.HOST,
    allowedHosts: config.allowedHosts
  });

  app.use(
    cors({
      origin: config.corsOrigins.includes("*") ? true : config.corsOrigins,
      exposedHeaders: ["Mcp-Session-Id"]
    })
  );

  const sessions = new Map<string, SessionRecord>();
  const mcpUrl = new URL("/mcp", config.publicBaseUrl);

  if (authEnabled) {
    app.use(
      mcpAuthMetadataRouter({
        oauthMetadata: buildOAuthMetadata(),
        resourceServerUrl: mcpUrl,
        scopesSupported: config.authRequiredScopes,
        resourceName: "Office MCP Server"
      })
    );
  }

  const authMiddleware = authEnabled
    ? requireBearerAuth({
        verifier: options.tokenVerifier ?? {
          verifyAccessToken: verifyBearerToken
        },
        requiredScopes: config.authRequiredScopes,
        resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(mcpUrl)
      })
    : undefined;

  app.get("/healthz", (_req, res) => {
    res.json({
      ok: true,
      authEnabled,
      graphTokenMode: config.GRAPH_TOKEN_MODE
    });
  });

  app.get("/diagnostics/auth", (_req, res) => {
    res.json({
      ok: true,
      ...getAuthDiagnostics()
    });
  });

  const handleMcpRequest = async (req: Request, res: Response) => {
    const sessionIdHeader = req.header("mcp-session-id");

    try {
      if (!sessionIdHeader && isInitializeRequest(req.body)) {
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          onsessioninitialized: (sessionId) => {
            const record = sessions.get(sessionId);
            if (record) {
              record.transport = transport;
            }
          }
        });

        const server = new McpServer(
          {
            name: "office-mcp-server",
            version: "0.1.0"
          },
          {
            capabilities: {
              logging: {}
            }
          }
        );

        registerOfficeTools(server, (sessionId) => sessions.get(sessionId ?? "")?.graphAccessToken);

        transport.onclose = () => {
          const sessionId = transport.sessionId;
          if (!sessionId) {
            return;
          }

          const record = sessions.get(sessionId);
          if (record) {
            record.closing = true;
            sessions.delete(sessionId);
          }
        };

        const bearerToken = readBearerToken(req);
        const graphAccessToken = bearerToken ? await getGraphAccessToken(bearerToken) : undefined;
        await server.connect(transport);
        await transport.handleRequest(req, res, req.body);

        if (transport.sessionId) {
          sessions.set(transport.sessionId, {
            transport,
            server,
            graphAccessToken
          });
        }
        return;
      }

      if (!sessionIdHeader) {
        res.status(400).json({
          jsonrpc: "2.0",
          error: { code: -32000, message: "Missing MCP session id." },
          id: null
        });
        return;
      }

      const record = sessions.get(sessionIdHeader);
      if (!record) {
        res.status(404).json({
          jsonrpc: "2.0",
          error: { code: -32001, message: "Unknown MCP session id." },
          id: null
        });
        return;
      }

      if (req.method === "DELETE") {
        record.closing = true;
      }

      await record.transport.handleRequest(req, res, req.body);

      if (req.method === "DELETE") {
        sessions.delete(sessionIdHeader);
        await record.server.close();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: { code: -32603, message },
          id: null
        });
      }
    }
  };

  const route = authMiddleware ? [authMiddleware, handleMcpRequest] : [handleMcpRequest];
  app.post("/mcp", ...route);
  app.get("/mcp", ...route);
  app.delete("/mcp", ...route);

  return app;
}

function readBearerToken(req: Request): string | undefined {
  const header = req.header("authorization");
  if (!header?.toLowerCase().startsWith("bearer ")) {
    return undefined;
  }

  return header.slice("Bearer ".length).trim();
}
