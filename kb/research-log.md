# Research Log

## 2026-06-29 - MCP remote auth pattern

- Source: MCP SDK docs and current SDK examples
- Date verified: 2026-06-29
- Finding: Streamable HTTP is the current remote transport to prefer. OAuth Protected Resource Metadata and bearer middleware are supported in the official SDK.
- Impact: build the server around Streamable HTTP and auth metadata routes.
- Follow-up: keep auth design compatible with Entra-issued bearer tokens.

## 2026-06-29 - Microsoft Work IQ preview docs

- Source: Microsoft Learn Work IQ MCP preview pages
- Date verified: 2026-06-29
- Finding: tool names and parameters are preview-only and explicitly unstable. Some file operations are currently described for files up to 5 MB.
- Impact: model capabilities, not preview naming, and add file-size guardrails.
- Follow-up: map scenarios to Graph endpoints instead of copying tool names.

## 2026-06-29 - Current MCP authorization expectations

- Source: MCP specification and SDK docs
- Date verified: 2026-06-29
- Finding: bearer authorization must be sent on every HTTP request, and bearer-protected remote servers should expose OAuth Protected Resource Metadata for discovery.
- Impact: keep auth middleware on all MCP routes and keep metadata routes enabled when auth is on.
- Follow-up: document production audience and scope expectations in Entra setup docs.

## 2026-06-29 - Microsoft identity on-behalf-of guidance

- Source: Microsoft Entra identity platform docs
- Date verified: 2026-06-29
- Finding: OBO is the recommended pattern for a mid-tier API that receives a user token and calls Microsoft Graph downstream.
- Impact: keep passthrough for development, but position OBO as the production path.
- Follow-up: add Entra setup and permissions matrix docs.

## 2026-06-29 - Remote MCP descriptor shape

- Source: MCP remote server guidance
- Date verified: 2026-06-29
- Finding: remote MCP servers are described with a manifest-style schema that points clients at a Streamable HTTP endpoint.
- Impact: add a repo-level remote server descriptor for operator use and future registry integration.
- Follow-up: keep the descriptor aligned with deployed base URLs during release packaging.

## 2026-06-29 - End-state verification boundary

- Source: current repo state and runtime verification
- Date verified: 2026-06-29
- Finding: local tests can prove build, transport, smoke-session behavior, and graceful Graph-token failures, but cannot prove delegated Microsoft Graph behavior without real tenant credentials.
- Impact: document live verification as a first-class phase instead of implying the local suite proves end-to-end completion.
- Follow-up: run the documented smoke path against a real Entra and Graph setup before declaring the implementation complete.

## 2026-06-29 - Operator diagnostics need to come before Graph debugging

- Source: current implementation work
- Date verified: 2026-06-29
- Finding: a lightweight auth diagnostics endpoint is useful for validating audience, token mode, and OBO prerequisites before attempting live Graph calls.
- Impact: expose non-secret auth diagnostics through HTTP for setup troubleshooting.
- Follow-up: use the diagnostics endpoint during live verification before testing bearer-protected MCP calls.

## 2026-06-29 - Local auth proof versus tenant auth proof

- Source: current automated tests
- Date verified: 2026-06-29
- Finding: the local suite can prove bearer-protected MCP route behavior using a mocked validated token, but it still cannot prove real Entra token validation or downstream Graph behavior.
- Impact: narrow the remaining gap to tenant-backed verification instead of generic auth uncertainty.
- Follow-up: run live verification with real tokens and app registrations.

## 2026-06-29 - Token introspection for operators

- Source: current implementation work
- Date verified: 2026-06-29
- Finding: a local token-inspection helper reduces live verification mistakes by surfacing audience, scope, tenant, and expiry issues before an MCP request is even sent.
- Impact: add a local token decoding utility to the repo.
- Follow-up: use it during passthrough and OBO verification before blaming MCP or Graph behavior.

## 2026-06-29 - Protected resource metadata path shape

- Source: MCP SDK auth router behavior
- Date verified: 2026-06-29
- Finding: protected resource metadata is served on a path-specific endpoint such as `/.well-known/oauth-protected-resource/mcp`, not only at the root metadata path.
- Impact: document and test the path-specific metadata URL.
- Follow-up: keep smoke and operator docs aligned with the deployed MCP path.

## 2026-06-29 - Diagnostics should include actionable warnings

- Source: current implementation work
- Date verified: 2026-06-29
- Finding: operators benefit from warnings about missing audience, incomplete OBO setup, and permissive CORS before attempting live verification.
- Impact: enrich auth diagnostics with warning output instead of only raw config summary.
- Follow-up: use the warning list as part of live readiness review.

## 2026-06-29 - Auth metadata endpoints depend on auth mode

- Source: local readiness verification
- Date verified: 2026-06-29
- Finding: when `AUTH_ENABLED=false`, protected resource metadata and OAuth authorization server metadata correctly return `404`; they are only exposed in auth-enabled mode.
- Impact: document that readiness behavior so local runs do not misinterpret it as a server bug.
- Follow-up: confirm both metadata endpoints return `200` during live auth-enabled verification.

## 2026-06-29 - Final phase needs an operator runbook, not just scattered docs

- Source: current repo state
- Date verified: 2026-06-29
- Finding: once implementation is locally mature, the remaining risk shifts to setup mistakes across env vars, app registrations, and token audiences.
- Impact: add a dedicated auth runbook and auth-focused env template.
- Follow-up: execute the runbook against a real tenant before declaring the project complete.
