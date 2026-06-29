import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const configSchema = z.object({
  PORT: z.coerce.number().default(3000),
  HOST: z.string().default("0.0.0.0"),
  PUBLIC_BASE_URL: z.string().url().default("http://localhost:3000"),
  ALLOWED_HOSTS: z.string().default("localhost,127.0.0.1"),
  CORS_ORIGINS: z.string().default("*"),
  AUTH_ENABLED: z.string().default("false").transform((value) => value === "true"),
  AUTH_TENANT_ID: z.string().default("common"),
  AUTH_RESOURCE_AUDIENCE: z.string().optional(),
  AUTH_REQUIRED_SCOPES: z.string().default("mcp:tools"),
  GRAPH_TOKEN_MODE: z.enum(["passthrough", "obo"]).default("passthrough"),
  MICROSOFT_CLIENT_ID: z.string().optional(),
  MICROSOFT_CLIENT_SECRET: z.string().optional(),
  MICROSOFT_CLIENT_TENANT_ID: z.string().optional(),
  GRAPH_DEFAULT_SCOPES: z.string().default("https://graph.microsoft.com/.default"),
  MAX_FILE_SIZE_BYTES: z.coerce.number().default(5 * 1024 * 1024)
});

const parsed = configSchema.parse(process.env);
const publicBaseUrl = new URL(parsed.PUBLIC_BASE_URL);

export const config = {
  ...parsed,
  publicBaseUrl,
  allowedHosts: parsed.ALLOWED_HOSTS.split(",").map((item) => item.trim()).filter(Boolean),
  corsOrigins: parsed.CORS_ORIGINS.split(",").map((item) => item.trim()).filter(Boolean),
  authRequiredScopes: parsed.AUTH_REQUIRED_SCOPES.split(",").map((item) => item.trim()).filter(Boolean),
  graphDefaultScopes: parsed.GRAPH_DEFAULT_SCOPES.split(",").map((item) => item.trim()).filter(Boolean),
  authority: `https://login.microsoftonline.com/${parsed.MICROSOFT_CLIENT_TENANT_ID ?? parsed.AUTH_TENANT_ID}`
};

export function assertOboConfig(): void {
  if (config.GRAPH_TOKEN_MODE !== "obo") {
    return;
  }

  if (!config.MICROSOFT_CLIENT_ID || !config.MICROSOFT_CLIENT_SECRET) {
    throw new Error("OBO mode requires MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET.");
  }
}
