# Phased Plan

## Phase 0

- Review current MCP, Work IQ, Microsoft Graph, and Entra guidance
- Capture findings in `kb/research-log.md`
- Refine the execution prompt and architecture

## Phase 1

- Bootstrap TypeScript project
- Add container setup
- Add docs and knowledgebase skeleton
- Stand up remote MCP server with Streamable HTTP

## Phase 2

- Add bearer auth and Protected Resource Metadata
- Add delegated Graph token provider with passthrough and OBO modes
- Ship user-context validation tools

## Phase 3

- Add workload tools for mail, calendar, OneDrive, SharePoint, Teams, Word, and cross-M365 search
- Add focused tests
- Add permission mapping and Entra setup guidance

## Phase 4

- Harden security
- Add CI and deployment notes
- Review gaps versus Work IQ scenarios

## Phase 5

- Expand beyond Work IQ parity with self-hosted convenience tools and richer Graph CRUD/action coverage
- Prioritize high-utility operator and productivity workflows over preview-surface name matching
