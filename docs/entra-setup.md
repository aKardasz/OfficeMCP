# Entra Setup

## Baseline setup

1. Register the MCP resource app in Microsoft Entra ID.
2. Expose an API audience for the MCP server.
3. Add delegated scopes for MCP access such as `mcp:tools`.
4. Register the client application that will call the MCP server.
5. Grant the client permission to request the MCP resource scopes.
6. Add Microsoft Graph delegated permissions required by the enabled tool families.
7. For OBO mode, configure the MCP app with a client secret or certificate and allow it to request downstream Graph tokens.

## Audience model

- Incoming bearer tokens should target the MCP resource audience, not Graph directly, in production OBO mode.
- Passthrough mode is useful for development and compatibility, but it is not the preferred production posture.

## Practical rollout order

1. Start with `User.Read`, `Mail.ReadBasic`, `Calendars.Read`, and `Files.Read`.
2. Add `Mail.Send` and `Calendars.ReadWrite` only when the write tools are enabled.
3. Add Teams and SharePoint scopes after tenant review.
