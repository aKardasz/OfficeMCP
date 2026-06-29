# Decisions

## 2026-06-29 - Stack

- Context: Need a current remote MCP implementation with Microsoft Graph integration.
- Options considered: Python FastMCP, .NET, Node.js TypeScript.
- Chosen option: Node.js + TypeScript + official MCP SDK.
- Why: strongest path for Streamable HTTP examples, straightforward containerization, and flexible Graph integration.
- Consequences: use Node-native tooling and Entra token handling in JS/TS.
