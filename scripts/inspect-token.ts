import { decodeJwt } from "jose";

const rawToken = process.argv[2] || process.env.SMOKE_BEARER_TOKEN;

if (!rawToken) {
  console.error("Usage: npm run inspect-token -- <jwt>");
  console.error("Or set SMOKE_BEARER_TOKEN in the environment.");
  process.exit(1);
}

try {
  const claims = decodeJwt(rawToken);
  const summary = {
    audience: claims.aud ?? null,
    issuer: claims.iss ?? null,
    subject: claims.sub ?? null,
    tenantId: claims.tid ?? null,
    clientId: claims.azp ?? claims.appid ?? null,
    scopes: typeof claims.scp === "string" ? claims.scp.split(" ") : [],
    expiresAt: claims.exp ?? null,
    issuedAt: claims.iat ?? null
  };

  console.log(JSON.stringify({ summary, claims }, null, 2));
} catch (error) {
  console.error("Failed to decode token.");
  console.error(error);
  process.exit(1);
}
