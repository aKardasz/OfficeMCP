# Deployment

## Recommended first hosting target

Azure Container Apps is the best default target for this server:

- container-native
- straightforward secret injection
- easy HTTPS exposure for remote MCP use
- good fit for a small Node.js HTTP server

Azure App Service is also viable if the team already standardizes on it.

## Environment model

Required baseline environment variables:

- `PUBLIC_BASE_URL`
- `AUTH_ENABLED`
- `AUTH_TENANT_ID`
- `AUTH_RESOURCE_AUDIENCE`
- `AUTH_REQUIRED_SCOPES`
- `GRAPH_TOKEN_MODE`

OBO mode additionally requires:

- `MICROSOFT_CLIENT_ID`
- `MICROSOFT_CLIENT_SECRET`
- `MICROSOFT_CLIENT_TENANT_ID`

## Entra app shape

Use two app concepts where possible:

1. Client application that obtains the user token
2. MCP resource application that validates the incoming token and, in OBO mode, exchanges it for a Graph token

## Production notes

- Use HTTPS only
- Configure a stable resource audience for the MCP server
- Keep the client secret in a secret store, not a checked-in env file
- Keep `AUTH_ENABLED=true`
- Limit CORS origins to trusted clients
- Review delegated scopes before rollout

## Container path

Build:

```bash
docker build -t office-mcp .
```

Run:

```bash
docker run --rm -p 3000:3000 --env-file .env office-mcp
```

Or with Docker Compose:

```bash
docker compose up --build
```

## Post-deploy verification

1. Check `/healthz`
2. Run `npm run smoke` against the deployed base URL by setting `SMOKE_BASE_URL`
3. For protected environments, provide a valid bearer token through `SMOKE_BEARER_TOKEN`
