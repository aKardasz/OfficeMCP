# PR Breakdown

## PR-001 Bootstrap

- Goal: project structure, docs, container, server skeleton
- Acceptance: repo builds and serves `/healthz` and `/mcp`

## PR-002 Auth Foundation

- Goal: remote MCP auth, metadata routes, delegated token handling
- Acceptance: authenticated request can resolve current user context

## PR-003 Core Workloads A

- Goal: user, mail, calendar
- Acceptance: tools return Graph-backed results

## PR-004 Core Workloads B

- Goal: OneDrive, SharePoint, Word
- Acceptance: search/list/read flows work, 5 MB guardrails documented

## PR-005 Collaboration + Retrieval

- Goal: Teams and cross-M365 retrieval
- Acceptance: joined teams and generic enterprise search work

## PR-006 Hardening

- Goal: tests, security review, deployment docs
- Acceptance: baseline production checklist exists and server passes test suite

## PR-007 Operator Experience

- Goal: remote server metadata, smoke tooling, and tool catalog
- Acceptance: the repo contains a remote MCP descriptor, smoke-test script, and operator docs for local and deployed verification

## PR-008 Clone Plus Expansion

- Goal: exceed baseline Work IQ usefulness with deeper Graph-backed workload tools
- Acceptance: user, mail, calendar, OneDrive, SharePoint, and Teams each expose richer read/write operations beyond the initial search/list baseline
