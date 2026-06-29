# Architecture

## Current recommendation

- Runtime: Node.js 24 + TypeScript
- MCP transport: Streamable HTTP
- MCP SDK: `@modelcontextprotocol/sdk`
- Identity: Microsoft Entra ID delegated user context
- Graph token strategy:
  - dev-friendly `passthrough` mode
  - production-oriented `obo` mode
- Hosting target: container-first, suitable for Azure Container Apps or App Service

## Why this shape

The latest MCP guidance favors remote servers over Streamable HTTP and exposes OAuth Protected Resource Metadata for bearer-protected resources. For Microsoft Graph, delegated user context is the right fit for "current user" behavior. Supporting both passthrough and OBO gives a practical path from local bring-up to production hardening.

## Capability mapping

- User: `/me`, `/me/manager`, `/organization`
- Mail: `/me/messages`, `/me/sendMail`, Graph search
- Calendar: `/me/events`, `/me/calendarView`
- OneDrive: `/me/drive`, `/me/drive/root/search`
- SharePoint: `/sites`, Graph search
- Teams: `/me/joinedTeams`, channels, messages
- Word: drive items plus document extraction for supported files
- Copilot-like retrieval: `/search/query` across messages, files, sites, events

## Known gaps

- Work IQ preview naming is not used directly.
- Full "Copilot parity" is not assumed. The first viable parity target is cross-M365 search plus workload-specific tools.
- Some Word/SharePoint/OneDrive scenarios may need approximation where Graph does not provide direct scenario parity.
- Teams and enterprise retrieval scenarios may need tenant-specific consent review before they are broadly usable.
