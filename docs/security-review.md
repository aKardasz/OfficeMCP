# Security Review

## Current stance

- Prefer delegated user context over app-only permissions.
- Prefer OBO in production so the MCP resource has its own audience and Graph tokens are minted server-side.
- Keep passthrough available for local integration and constrained environments.

## Risks to manage

- token audience confusion
- overbroad Graph permissions
- tenant isolation
- secrets in container environment
- PII leakage in logs
- message and file content overexposure

## Immediate controls

- optional bearer enforcement
- JWT validation against Entra JWKS
- scope checks for MCP access
- file size guardrails
- explicit tool descriptions and least-surprise parameters
