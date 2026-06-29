# Testing Strategy

- Unit tests for config, auth helpers, and Graph request shaping
- Integration tests for Express endpoints and MCP transport wiring
- Contract tests for tool registration and basic call paths
- Mocked Graph responses for workload tools
- Optional live smoke tests behind environment flags
- CI should run typecheck, unit tests, transport tests, and build on every PR
- Expansion work should keep adding tool-list coverage so new workload tools remain discoverable and do not silently disappear
