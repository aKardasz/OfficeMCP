# Live Verification

This project now has local verification for build, transport, and smoke-test behavior. Full completion of the Microsoft Graph and Entra portions still requires running against a real tenant.

## What local verification proves

- the server builds
- the MCP transport initializes correctly over Streamable HTTP
- sessions can be created and closed
- tool calls flow through the MCP session correctly
- tool metadata such as read-only hints is exposed through MCP tool listing
- bearer-protected MCP routes accept a valid verified token shape and reject missing authorization
- Graph-backed tools fail gracefully when no Graph token is available

## What still requires a real tenant

- incoming token validation against a real Entra application registration
- OBO token exchange against Microsoft Graph
- real delegated scope consent behavior
- workload-specific Graph results for mail, calendar, OneDrive, SharePoint, Teams, Word, and M365 search

## Suggested live verification order

1. Configure Entra apps as described in [entra-setup.md](./entra-setup.md)
2. Use [auth-runbook.md](./auth-runbook.md) as the execution checklist
3. Check `/diagnostics/auth` and confirm the audience, token mode, OBO configuration, and warning list look correct
4. Inspect the bearer token locally with `npm run inspect-token -- "<jwt>"` and confirm audience, scopes, tenant, and expiry
5. Run `npm run live-readiness` and confirm the health and metadata endpoints respond as expected
   - When `AUTH_ENABLED=false`, auth metadata endpoints are expected to return `404`
   - When `AUTH_ENABLED=true`, auth metadata endpoints should return `200`
6. Start with `GRAPH_TOKEN_MODE=passthrough`
7. Obtain a bearer token for the MCP resource audience
8. Run:

```bash
SMOKE_BEARER_TOKEN="<token>" SMOKE_TOOL=user_get_profile npm run smoke
```

9. Verify read-only tools one family at a time
10. Switch to `GRAPH_TOKEN_MODE=obo`
11. Re-run the same smoke path and confirm downstream Graph access still works
12. Only then enable mutating tools such as `mail_send_message` and `calendar_create_event`

## Recommended live smoke commands

```bash
SMOKE_BEARER_TOKEN="<token>" SMOKE_TOOL=user_get_profile npm run smoke
SMOKE_BEARER_TOKEN="<token>" SMOKE_TOOL=mail_list_messages SMOKE_TOOL_ARGS='{"top":5}' npm run smoke
SMOKE_BEARER_TOKEN="<token>" SMOKE_TOOL=calendar_list_events SMOKE_TOOL_ARGS='{"top":5}' npm run smoke
SMOKE_BEARER_TOKEN="<token>" SMOKE_TOOL=onedrive_list_recent npm run smoke
SMOKE_BEARER_TOKEN="<token>" SMOKE_TOOL=sharepoint_search_sites SMOKE_TOOL_ARGS='{"query":"contoso"}' npm run smoke
SMOKE_BEARER_TOKEN="<token>" SMOKE_TOOL=teams_list_joined npm run smoke
SMOKE_BEARER_TOKEN="<token>" SMOKE_TOOL=copilot_search_m365 SMOKE_TOOL_ARGS='{"query":"quarterly plan"}' npm run smoke
```

## Completion note

Until the live verification steps above are run successfully with tenant-backed credentials, the implementation is structurally strong but not fully proven end to end.
