# C4 Context Diagram: Automaker

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis + architecture-overview -->
<!-- Status: generated -->

## System Context

This diagram shows Automaker in the context of its users and external systems.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                              │
│                           EXTERNAL CONTEXT                                   │
│                                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│                                                                              │
│   ┌──────────────┐                                                          │
│   │              │                                                          │
│   │  Developer   │  Uses Automaker to implement features                    │
│   │              │  via AI agents                                           │
│   │              │                                                          │
│   └──────┬───────┘                                                          │
│          │                                                                   │
│          │ Creates features, reviews code,                                  │
│          │ approves plans, configures settings                              │
│          │                                                                   │
│          ▼                                                                   │
│   ┌──────────────────────────────────────────────────────────────┐          │
│   │                                                               │          │
│   │                    AUTOMAKER                                  │          │
│   │                                                               │          │
│   │  Autonomous AI Development Studio                            │          │
│   │                                                               │          │
│   │  • Kanban-based feature workflow                             │          │
│   │  • AI agent execution with Claude Agent SDK                  │          │
│   │  • Git worktree isolation for safety                         │          │
│   │  • Real-time streaming via WebSocket                         │          │
│   │  • Context-aware prompt engineering                          │          │
│   │                                                               │          │
│   └───────────────┬──────────────────────┬───────────────────────┘          │
│                   │                      │                                   │
│                   │                      │                                   │
│                   ▼                      ▼                                   │
│   ┌───────────────────────────┐  ┌─────────────────────────────────┐        │
│   │                           │  │                                 │        │
│   │  Anthropic Claude API     │  │  Git Version Control System     │        │
│   │                           │  │                                 │        │
│   │  • claude-opus-4-5        │  │  • Local git repository         │        │
│   │  • claude-sonnet-4        │  │  • Git worktrees for isolation  │        │
│   │  • claude-haiku-4-5       │  │  • Branch management            │        │
│   │                           │  │  • Diff generation              │        │
│   │  Provides AI reasoning    │  │                                 │        │
│   │  and code generation      │  │  Provides version control       │        │
│   │  via Claude Agent SDK     │  │  and feature isolation          │        │
│   │                           │  │                                 │        │
│   └───────────────────────────┘  └─────────────────────────────────┘        │
│                                                                              │
│                                                                              │
│   ┌───────────────────────────┐  ┌─────────────────────────────────┐        │
│   │                           │  │                                 │        │
│   │  Project Codebase         │  │  File System                    │        │
│   │                           │  │                                 │        │
│   │  • Source code files      │  │  • .automaker/ folder           │        │
│   │  • Configuration          │  │  • DATA_DIR (settings, keys)    │        │
│   │  • Dependencies           │  │  • Agent session storage        │        │
│   │  • Tests                  │  │  • Feature metadata             │        │
│   │                           │  │                                 │        │
│   │  Automaker reads/writes   │  │  Automaker persists data        │        │
│   │  code via AI agents       │  │  without using a database       │        │
│   │                           │  │                                 │        │
│   └───────────────────────────┘  └─────────────────────────────────┘        │
│                                                                              │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

## System Boundary

**Inside the System (Automaker)**:

- Web UI (React + Vite)
- Desktop App (Electron)
- Backend Server (Express + WebSocket)
- Shared Libraries (7 npm packages)

**Outside the System**:

- **Developer**: Creates features, reviews AI-generated code, configures settings
- **Anthropic Claude API**: Provides AI reasoning via Claude Agent SDK
- **Git**: Version control system (local repository)
- **Project Codebase**: Source code being modified by AI agents
- **File System**: Persistent storage for settings, credentials, sessions

## External Dependencies

| External System      | Type            | Protocol         | Purpose                                               |
| -------------------- | --------------- | ---------------- | ----------------------------------------------------- |
| Anthropic Claude API | AI Service      | HTTPS/REST + SSE | AI reasoning, code generation, tool use               |
| Git                  | Version Control | Git CLI          | Worktree creation, branch management, diff generation |
| Project Codebase     | File System     | File I/O         | Source code read/write operations                     |
| File System          | Storage         | File I/O         | Settings, credentials, agent sessions                 |

## Data Flows

### Inbound Data Flows

| Source           | Destination      | Data                                      | Protocol       |
| ---------------- | ---------------- | ----------------------------------------- | -------------- |
| Developer        | Automaker UI     | Feature descriptions, settings, approvals | HTTP/WebSocket |
| Anthropic API    | Automaker Server | AI responses, tool results                | HTTPS/SSE      |
| Git              | Automaker Server | Repository status, diffs, logs            | Git CLI output |
| Project Codebase | Automaker Server | File contents, directory structures       | File I/O       |

### Outbound Data Flows

| Source           | Destination      | Data                                    | Protocol        |
| ---------------- | ---------------- | --------------------------------------- | --------------- |
| Automaker UI     | Developer        | Feature status, agent output, logs      | HTTP/WebSocket  |
| Automaker Server | Anthropic API    | Prompts, context, tool requests         | HTTPS           |
| Automaker Server | Git              | Commands (worktree add, checkout, diff) | Git CLI         |
| Automaker Server | Project Codebase | Code modifications, new files           | File I/O        |
| Automaker Server | File System      | Settings, credentials, sessions         | File I/O (JSON) |

## Security Boundaries

### Authentication

- **Anthropic API**: API key stored in `DATA_DIR/credentials.json` or environment variable
- **Developer Access**: No authentication (local application)

### Authorization

- **File System Access**: Optionally restricted to `ALLOWED_ROOT_DIRECTORY`
- **Git Operations**: Must be within valid git repository
- **API Key Access**: Read-only access to credentials file

### Network Boundaries

- **Localhost Only** (default): UI (3007), Server (3008)
- **External**: Anthropic API (api.anthropic.com)

## Deployment Contexts

### Web Browser Mode

```
Developer Browser → http://localhost:3007 (Vite) → localhost:3008 (Server) → Anthropic API
                                                                          → Git
                                                                          → File System
```

### Electron Desktop Mode

```
Developer Desktop App (Electron) → Embedded Server → Anthropic API
                                                    → Git
                                                    → File System
```

## System Characteristics

| Characteristic   | Description                                          |
| ---------------- | ---------------------------------------------------- |
| **Users**        | Individual developers or small teams                 |
| **Scale**        | Single-user, local execution                         |
| **Availability** | On-demand (runs when developer launches)             |
| **Performance**  | Bounded by AI API response time (seconds to minutes) |
| **Data Volume**  | Low (feature metadata, settings, agent sessions)     |
| **Persistence**  | File-based (no database)                             |

## Quality Attributes

| Quality             | Strategy                                            |
| ------------------- | --------------------------------------------------- |
| **Safety**          | Git worktree isolation protects master branch       |
| **Reliability**     | Event-driven architecture with error handling       |
| **Usability**       | Kanban UI, keyboard shortcuts, real-time feedback   |
| **Extensibility**   | Provider abstraction supports multiple AI services  |
| **Maintainability** | Monorepo with shared packages, modular architecture |

## Related Documentation

- [Container Diagram](container.md) - Internal structure of Automaker system
- [Component Diagrams](component.md) - Detailed component breakdowns
- [Architecture Overview](../architecture-overview.md) - Detailed architectural patterns
- [Integration/Authentication](../../integration/authentication.md) - API authentication details

## Sources

- `apps/server/src/` - Server implementation analysis
- `apps/ui/src/` - UI implementation analysis
- `libs/` - Shared package analysis
- `.architecture/design/architecture-overview.md` - Architectural patterns
- `.architecture/integration/` - API contracts and external integrations
