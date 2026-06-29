import { ConfidentialClientApplication } from "@azure/msal-node";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { OAuthMetadata } from "@modelcontextprotocol/sdk/shared/auth.js";

import { assertOboConfig, config } from "./config.js";

type VerifiedAuth = {
  token: string;
  clientId: string;
  scopes: string[];
  expiresAt?: number;
  subject?: string;
  tenantId?: string;
};

const jwks = createRemoteJWKSet(
  new URL(`https://login.microsoftonline.com/${config.AUTH_TENANT_ID}/discovery/v2.0/keys`)
);

const confidentialClient =
  config.GRAPH_TOKEN_MODE === "obo" && config.MICROSOFT_CLIENT_ID && config.MICROSOFT_CLIENT_SECRET
    ? new ConfidentialClientApplication({
        auth: {
          clientId: config.MICROSOFT_CLIENT_ID,
          clientSecret: config.MICROSOFT_CLIENT_SECRET,
          authority: config.authority
        }
      })
    : undefined;

export function buildOAuthMetadata(): OAuthMetadata {
  const tenant = config.AUTH_TENANT_ID;
  const issuer = `https://login.microsoftonline.com/${tenant}/v2.0`;

  return {
    issuer,
    authorization_endpoint: `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize`,
    token_endpoint: `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`,
    jwks_uri: `https://login.microsoftonline.com/${tenant}/discovery/v2.0/keys`,
    response_types_supported: ["code"]
  };
}

export async function verifyBearerToken(token: string): Promise<VerifiedAuth> {
  const expectedAudience = config.AUTH_RESOURCE_AUDIENCE || config.MICROSOFT_CLIENT_ID;

  const { payload } = await jwtVerify(token, jwks, {
    issuer: [
      `https://login.microsoftonline.com/${config.AUTH_TENANT_ID}/v2.0`,
      `https://sts.windows.net/${config.AUTH_TENANT_ID}/`
    ],
    audience: expectedAudience
  });

  const scopes = String(payload.scp ?? "")
    .split(" ")
    .map((scope) => scope.trim())
    .filter(Boolean);

  return {
    token,
    clientId:
      typeof payload.azp === "string"
        ? payload.azp
        : typeof payload.appid === "string"
          ? payload.appid
          : "unknown-client",
    scopes,
    expiresAt: typeof payload.exp === "number" ? payload.exp : undefined,
    subject: typeof payload.sub === "string" ? payload.sub : undefined,
    tenantId: typeof payload.tid === "string" ? payload.tid : undefined
  };
}

export async function getGraphAccessToken(userToken: string): Promise<string> {
  if (config.GRAPH_TOKEN_MODE === "passthrough") {
    return userToken;
  }

  assertOboConfig();

  if (!confidentialClient) {
    throw new Error("Confidential client not configured for OBO mode.");
  }

  const response = await confidentialClient.acquireTokenOnBehalfOf({
    oboAssertion: userToken,
    scopes: config.graphDefaultScopes,
    skipCache: false
  });

  if (!response?.accessToken) {
    throw new Error("Failed to acquire Microsoft Graph token via OBO.");
  }

  return response.accessToken;
}

export function getAuthDiagnostics() {
  const expectedAudience = config.AUTH_RESOURCE_AUDIENCE || config.MICROSOFT_CLIENT_ID;
  const warnings: string[] = [];

  if (!config.AUTH_ENABLED) {
    warnings.push("AUTH_ENABLED is false; bearer-protected MCP behavior is disabled.");
  }

  if (!expectedAudience) {
    warnings.push("No expected MCP resource audience is configured.");
  }

  if (config.GRAPH_TOKEN_MODE === "obo" && !config.MICROSOFT_CLIENT_ID) {
    warnings.push("OBO mode is enabled but MICROSOFT_CLIENT_ID is not configured.");
  }

  if (config.GRAPH_TOKEN_MODE === "obo" && !config.MICROSOFT_CLIENT_SECRET) {
    warnings.push("OBO mode is enabled but MICROSOFT_CLIENT_SECRET is not configured.");
  }

  if (config.CORS_ORIGINS.trim() === "*") {
    warnings.push("CORS_ORIGINS is set to '*'; tighten this for production.");
  }

  return {
    authEnabled: config.AUTH_ENABLED,
    tenantId: config.AUTH_TENANT_ID,
    expectedAudience: expectedAudience ?? null,
    tokenMode: config.GRAPH_TOKEN_MODE,
    requiredScopes: config.authRequiredScopes,
    authority: config.authority,
    hasClientId: Boolean(config.MICROSOFT_CLIENT_ID),
    hasClientSecret: Boolean(config.MICROSOFT_CLIENT_SECRET),
    oboConfigured:
      config.GRAPH_TOKEN_MODE !== "obo" ||
      (Boolean(config.MICROSOFT_CLIENT_ID) && Boolean(config.MICROSOFT_CLIENT_SECRET))
    ,
    warnings
  };
}
