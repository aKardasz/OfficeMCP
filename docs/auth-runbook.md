# Auth Runbook

## Goal

Bring the server up in bearer-protected mode and verify that the MCP auth surface is correct before testing Graph-backed tools.

## Recommended order

1. Copy `.env.auth.example` to `.env`
2. Fill in the Entra app values
3. Start the server:

```bash
npm run dev
```

Or with Docker:

```bash
docker compose up --build
```

4. Run readiness checks:

```bash
npm run live-readiness
```

5. Inspect a bearer token locally:

```bash
npm run inspect-token -- "<jwt>"
```

6. Run authenticated smoke calls:

```bash
SMOKE_BEARER_TOKEN="<jwt>" npm run smoke
SMOKE_BEARER_TOKEN="<jwt>" SMOKE_TOOL=user_get_profile npm run smoke
```

## Expected auth-enabled behavior

- `/healthz` returns `200`
- `/diagnostics/auth` returns `200`
- `/.well-known/oauth-protected-resource/mcp` returns `200`
- `/.well-known/oauth-authorization-server` returns `200`
- unauthenticated `POST /mcp` returns `401`
- authenticated `POST /mcp` initializes a session

## Common failures

### Missing or wrong audience

Symptoms:
- token decodes fine locally
- MCP initialize returns `401`

Checks:
- compare token `aud` with `AUTH_RESOURCE_AUDIENCE`
- confirm the client is requesting a token for the MCP resource, not Graph directly

### OBO not configured

Symptoms:
- MCP initialize succeeds
- Graph-backed tools fail when called

Checks:
- `/diagnostics/auth` warning list
- `MICROSOFT_CLIENT_ID`
- `MICROSOFT_CLIENT_SECRET`
- `GRAPH_TOKEN_MODE=obo`

### Missing Graph consent

Symptoms:
- auth works
- specific workload tools fail with Graph permission errors

Checks:
- compare failing tool family to [permissions-matrix.md](./permissions-matrix.md)
- confirm delegated permissions and admin consent where needed
