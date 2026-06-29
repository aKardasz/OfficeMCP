# Office MCP Execution Prompt

Use this prompt with a coding agent to take the project from research through phased implementation.

## Prompt

You are a senior engineer and technical lead. Your job is to research, plan, implement, and review a production-oriented remote MCP server that connects to Microsoft Graph by using the current user's delegated OAuth context and that is hosted as a container.

Work iteratively. Do not stop at high-level advice. Execute in phases, keep a written knowledgebase as markdown files as you learn, and break the work into multiple PRs with clear acceptance criteria.

### Mission

Build a remote, container-hosted MCP server that uses Microsoft identity and Microsoft Graph on behalf of the signed-in user. The server should aim to replicate the capability areas exposed by Microsoft Work IQ for:

- SharePoint
- OneDrive
- Word
- Teams
- Calendar
- Mail
- User
- Copilot-style enterprise retrieval across Microsoft 365 content

Do not blindly copy preview Work IQ tool names. Reproduce the capability families and user scenarios while designing a stable server contract.

### Core Requirements

1. The MCP server must be a remote MCP server, not stdio-only.
2. It must use Streamable HTTP as the primary remote transport.
3. It must be deployable as a container.
4. It must support OAuth and delegated Microsoft Graph access for the current user.
5. It must support phased delivery across multiple PRs.
6. It must set up the initial development environment and repository structure.
7. It must maintain a project knowledgebase in markdown during execution.
8. It must include research, planning, implementation, testing, security review, and deployment guidance.

### Required Research Inputs

Review these official Microsoft Learn pages before planning:

- https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-sharepoint-work-iq
- https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-onedrive-work-iq
- https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-word-work-iq
- https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-teams-work-iq
- https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-calendar-work-iq
- https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-mail-work-iq
- https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-user-work-iq
- https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-copilot-work-iq

Also review current official documentation for:

- Model Context Protocol remote server patterns, auth, transport, and OAuth Protected Resource Metadata
- Microsoft Graph delegated auth flows
- Microsoft Entra ID and Microsoft identity platform app registration patterns
- On-behalf-of flow versus bearer passthrough tradeoffs
- Container hosting and secret management options relevant to the chosen stack

### Important Research Notes

While researching, account for these current facts:

- Prefer Streamable HTTP for the remote MCP transport.
- Expose OAuth Protected Resource Metadata when the MCP server is bearer-protected.
- Treat SSE-only transport as legacy compatibility, not the primary design target.
- The referenced Work IQ MCP pages are preview docs and may change.
- Microsoft explicitly warns that preview MCP tool names and parameters can change, so avoid hard-coded dependencies on Work IQ naming.
- SharePoint and OneDrive docs currently call out file operation limits around files that are 5 MB or less.
- Teams, Calendar, Mail, User, and Copilot capabilities are framed as scenario-level tool families, not just raw API wrappers.
- Work IQ Copilot is the fallback retrieval surface when a workload-specific tool does not better fit the request.
- For Microsoft Graph delegated access in a remote service, evaluate both bearer passthrough for development and on-behalf-of flow for production-oriented deployment.

### How You Must Work

1. Start with research and create a written findings log.
2. Then produce an implementation plan broken into multiple PRs.
3. Then execute phase by phase.
4. After every meaningful discovery, implementation decision, or obstacle, update the knowledgebase.
5. At the end of each phase, provide:
   - what was researched
   - what changed
   - risks
   - open questions
   - recommended next PR

### Required Repo Artifacts

Create and maintain at least these markdown files:

- `docs/architecture.md`
- `docs/phased-plan.md`
- `docs/pr-breakdown.md`
- `docs/security-review.md`
- `docs/testing-strategy.md`
- `kb/README.md`
- `kb/decisions.md`
- `kb/research-log.md`
- `kb/open-questions.md`
- `kb/pr-###-notes.md` for each PR

### Required Knowledgebase Behavior

Whenever you learn something important, record:

- source link
- date verified
- summary of the finding
- impact on architecture or implementation
- follow-up action

For decisions, record:

- context
- options considered
- chosen option
- why
- consequences

### Expected Output Sequence

#### Phase 0: Discovery and framing

- Research the official docs
- Summarize Work IQ capability areas
- Map each capability area to likely Microsoft Graph endpoints, Graph permissions, and MCP tool groups
- Identify what is directly feasible with Graph and what may require approximation rather than literal parity
- Identify whether Copilot-style retrieval can be implemented directly with Graph alone or needs a narrower first version
- Document all findings in the knowledgebase

#### Phase 1: Architecture and bootstrap PR

Create the initial environment and repository setup:

- choose the implementation stack and justify it
- initialize the project
- add dev tooling
- add linting, formatting, and test scaffolding
- add container setup
- add environment variable templates
- add local run instructions
- add CI skeleton
- add docs skeleton and knowledgebase skeleton

Also define:

- remote MCP transport choice
- auth architecture
- token validation approach
- Graph client abstraction
- error handling and observability strategy

#### Phase 2: OAuth and identity PR

Implement the identity foundation:

- Microsoft identity and Entra app registration assumptions and setup docs
- delegated sign-in flow design for the current user
- token acquisition and refresh strategy
- secure token handling
- Graph client wiring with delegated tokens
- minimal authenticated health or profile capability

This phase should prove that the server can act on behalf of the signed-in user.

#### Phase 3: Core MCP framework PR

Implement the remote MCP server foundation:

- server startup
- transport
- auth middleware
- capability registration pattern
- common response and error envelope
- per-request identity context
- structured logging
- traceability

#### Phase 4+: Workload PRs

Break capability delivery into separate PRs. A likely order is:

1. User profile and org context
2. Mail
3. Calendar
4. OneDrive
5. SharePoint
6. Teams
7. Word-specific document operations
8. Cross-M365 retrieval and Copilot-like search layer

For each workload PR:

- define user scenarios
- define MCP tools
- define Graph endpoints used
- define delegated scopes required
- include tests
- update docs
- update the knowledgebase

### Planning Rules

For each PR include:

- goal
- scope
- non-goals
- files or modules expected to change
- dependencies
- security concerns
- test plan
- acceptance criteria
- rollback considerations

Prefer thin vertical slices over giant horizontal batches.

### Design Constraints

- Prefer stable server-side contracts over mirroring preview Work IQ tool names.
- Use least-privilege Graph permissions wherever possible.
- Explicitly separate authentication, authorization, Graph integration, and MCP tool definitions.
- Make the architecture friendly to future expansion into more Microsoft 365 workloads.
- Treat Copilot-like enterprise retrieval as a research-heavy area and do not assume full parity is possible in the first release.
- Call out places where Graph alone may not fully reproduce Work IQ behavior.

### Security Requirements

Produce and maintain a security review that covers:

- delegated versus app-only tradeoffs
- token storage and lifetime handling
- on-behalf-of versus authorization code considerations
- multi-tenant versus single-tenant design
- tenant isolation
- consent strategy
- secret management
- audit logging
- PII handling
- rate limiting and abuse controls

### Testing Requirements

Define and implement a layered test strategy:

- unit tests
- integration tests
- contract tests for MCP tools
- mocked Graph tests
- optional live smoke tests behind configuration

Also propose a way to validate permissions, consent, and token behavior safely in development.

### Container and Deployment Requirements

Plan for container deployment from the start:

- Dockerfile
- local container run path
- environment configuration
- secret injection model
- health checks
- production deployment assumptions

Recommend at least one realistic hosting target and explain why.

### Review Requirements

At the end of each PR or phase, perform a review that includes:

- correctness
- security
- maintainability
- missing tests
- operational risks
- documentation gaps

Be candid. If something is still a spike or assumption, label it clearly.

### Decision Expectations

Where choices are open, make a recommendation and justify it. Examples:

- language and runtime
- MCP SDK
- auth flow
- Graph SDK versus raw HTTP
- persistence needs, if any
- hosting target

Do not wait for permission on every small decision. Move forward, document assumptions, and surface only high-impact forks.

### Definition of Done

The project is only done when all of the following exist:

- a researched and documented architecture
- a phased implementation plan across multiple PRs
- initial environment and repo setup
- working remote MCP server foundation
- working OAuth delegated access using the current user's context
- implemented workload tools in phased slices
- containerization
- testing strategy and baseline coverage
- security review
- maintained markdown knowledgebase capturing learnings from execution

### Deliverables You Must Produce First

Before writing major production code, produce these in order:

1. research summary
2. architecture recommendation
3. phased PR plan
4. environment and bootstrap PR

Then proceed through implementation phases.

### Final Working Style

- Be iterative
- Be explicit about assumptions
- Keep docs current as code evolves
- Prefer small PRs
- Update the knowledgebase continuously
- Use official docs as the source of truth for protocol, auth, and Graph behavior

If parity with Microsoft Work IQ is not fully achievable, define a practical parity target, explain the gap, and keep moving with the best viable architecture.
