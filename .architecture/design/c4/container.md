# C4 Container Diagram: Automaker

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis + monorepo structure -->
<!-- Status: generated -->

## Container Overview

This diagram shows the high-level containers (applications and data stores) that make up Automaker.

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                      │
│                              AUTOMAKER SYSTEM                                        │
│                                                                                      │
├─────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                      │
│                                                                                      │
│   Developer                                                                          │
│      │                                                                               │
│      │ Uses web browser or                                                          │
│      │ desktop app                                                                   │
│      ▼                                                                               │
│   ┌────────────────────────────────────────────────────────────────┐                │
│   │                                                                 │                │
│   │                UI APPLICATION                                   │                │
│   │                                                                 │                │
│   │  Technology: React 19 + Vite 7 + Electron 39 (optional)        │                │
│   │  Port: 3007 (web) / embedded (Electron)                        │                │
│   │                                                                 │                │
│   │  Components:                                                    │                │
│   │  • TanStack Router (file-based routing)                        │                │
│   │  • Zustand stores (app-store, setup-store)                     │                │
│   │  • View components (Board, Agent, Spec, Settings, etc.)        │                │
│   │  • API client (fetch + WebSocket)                              │                │
│   │  • Tailwind CSS 4 + shadcn components                          │                │
│   │                                                                 │                │
│   │  Responsibilities:                                              │                │
│   │  • Render Kanban board UI                                      │                │
│   │  • Display real-time agent output                              │                │
│   │  • Handle user interactions (create/execute/approve features)  │                │
│   │  • Manage client-side state                                    │                │
│   │  • Theme switching (40+ themes)                                │                │
│   │                                                                 │                │
│   └───────────────────┬────────────────────────────────────────────┘                │
│                       │                                                              │
│                       │ HTTP REST API (port 3008/api)                               │
│                       │ WebSocket (port 3008, events)                               │
│                       │                                                              │
│                       ▼                                                              │
│   ┌────────────────────────────────────────────────────────────────┐                │
│   │                                                                 │                │
│   │                SERVER APPLICATION                               │                │
│   │                                                                 │                │
│   │  Technology: Node.js + Express 5 + WebSocket (ws)              │                │
│   │  Port: 3008                                                     │                │
│   │                                                                 │                │
│   │  Components:                                                    │                │
│   │  • Express routes (features, agent, worktree, auto-mode, etc.) │                │
│   │  • Services (AgentService, AutoModeService, FeatureLoader)     │                │
│   │  • Providers (ClaudeProvider, CodexProvider, OpenRouterProvider)│               │
│   │  • WebSocket event emitters                                    │                │
│   │  • Terminal service (node-pty)                                 │                │
│   │                                                                 │                │
│   │  Responsibilities:                                              │                │
│   │  • Manage feature lifecycle (CRUD, state transitions)          │                │
│   │  • Execute AI agents via Claude Agent SDK                      │                │
│   │  • Create/manage git worktrees                                 │                │
│   │  • Stream events to UI via WebSocket                           │                │
│   │  • Load context files for prompts                              │                │
│   │  • Handle authentication (API keys)                            │                │
│   │                                                                 │                │
│   └───────────┬──────────────────────┬─────────────────────────────┘                │
│               │                      │                                               │
│               │ Uses                 │ Uses                                          │
│               ▼                      ▼                                               │
│   ┌────────────────────────┐  ┌────────────────────────────────────┐                │
│   │                        │  │                                    │                │
│   │  SHARED LIBRARIES      │  │  FILE-BASED STORAGE                │                │
│   │                        │  │                                    │                │
│   │  @automaker/types      │  │  Technology: JSON files            │                │
│   │  @automaker/utils      │  │  No database                       │                │
│   │  @automaker/prompts    │  │                                    │                │
│   │  @automaker/platform   │  │  Per-Project Storage:              │                │
│   │  @automaker/model-     │  │  • .automaker/features/            │                │
│   │    resolver            │  │    └── {featureId}/feature.json    │                │
│   │  @automaker/dependency-│  │  • .automaker/context/             │                │
│   │    resolver            │  │  • .automaker/settings.json        │                │
│   │  @automaker/git-utils  │  │  • .automaker/spec.md              │                │
│   │                        │  │                                    │                │
│   │  Responsibilities:     │  │  Global Storage (DATA_DIR):        │                │
│   │  • Type definitions    │  │  • settings.json                   │                │
│   │  • Logging, errors     │  │  • credentials.json                │                │
│   │  • Prompt templates    │  │  • sessions-metadata.json          │                │
│   │  • Model resolution    │  │  • agent-sessions/                 │                │
│   │  • Git operations      │  │                                    │                │
│   │  • Context loading     │  │  Responsibilities:                 │                │
│   │                        │  │  • Persist all application data    │                │
│   │                        │  │  • Store feature metadata          │                │
│   │                        │  │  • Store agent conversation history│                │
│   │                        │  │  • Store user settings/credentials │                │
│   │                        │  │                                    │                │
│   └────────────────────────┘  └────────────────────────────────────┘                │
│                                                                                      │
│                                                                                      │
│   External Systems (shown for reference):                                           │
│                                                                                      │
│   ┌────────────────────────┐  ┌──────────────────┐  ┌────────────────────┐         │
│   │ Anthropic Claude API   │  │ Git Repository   │  │ Project Codebase   │         │
│   │ (via Claude Agent SDK) │  │ (git CLI)        │  │ (file system)      │         │
│   └────────────────────────┘  └──────────────────┘  └────────────────────┘         │
│            ▲                           ▲                      ▲                     │
│            │                           │                      │                     │
│            └───────────────────────────┴──────────────────────┘                     │
│                    Server calls these external systems                              │
│                                                                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

## Container Details

### 1. UI Application

**Technology**: React 19, Vite 7, Electron 39, TypeScript 5.9
**Source Path**: `apps/ui/`
**Deployment**: Web browser (localhost:3007) or Electron desktop app

**Key Dependencies**:
- `@tanstack/react-router` - File-based routing
- `zustand` - State management with persistence
- `tailwindcss` - Utility-first CSS
- `@radix-ui/*` - Headless UI components
- `@anthropic-ai/sdk` - Browser SDK (optional, for direct API access)

**API Communication**:
```typescript
// REST API calls
fetch('http://localhost:3008/api/features/create', {
  method: 'POST',
  body: JSON.stringify({ projectPath, feature })
})

// WebSocket events
ws = new WebSocket('ws://localhost:3008');
ws.onmessage = (event) => {
  const { type, data } = JSON.parse(event.data);
  // Handle agent:output, agent:progress, etc.
};
```

**State Management**:
- `app-store.ts`: Global app state (themes, keyboard shortcuts, settings)
- `setup-store.ts`: Setup wizard state (first-run experience)
- Local component state (React hooks)

### 2. Server Application

**Technology**: Node.js, Express 5, WebSocket (ws), TypeScript 5.9
**Source Path**: `apps/server/`
**Deployment**: Standalone process (port 3008)

**Key Dependencies**:
- `express` - HTTP server and routing
- `ws` - WebSocket server for real-time events
- `@anthropic-ai/agent-sdk` - Claude Agent SDK for AI execution
- `node-pty` - Terminal emulation
- `@automaker/*` - All shared libraries

**Architecture**:
```
apps/server/src/
├── routes/           # Express route handlers (30+ endpoints)
│   ├── features/     # Feature CRUD and lifecycle
│   ├── agent/        # Agent execution and chat
│   ├── auto-mode/    # Auto-mode batch execution
│   ├── worktree/     # Git worktree management
│   └── ...
├── services/         # Business logic layer
│   ├── AgentService.ts
│   ├── AutoModeService.ts
│   ├── FeatureLoader.ts
│   └── TerminalService.ts
├── providers/        # AI provider abstraction
│   ├── ClaudeProvider.ts
│   ├── CodexProvider.ts
│   └── OpenRouterProvider.ts
└── lib/              # Server utilities
    ├── events.ts     # EventEmitter factory
    ├── auth.ts       # API key validation
    └── worktree-meta.ts
```

**Event-Driven Pattern**:
```typescript
// Create event emitter for operation
const events = createEventEmitter();

// Emit progress events
events.emit('agent:progress', { message, stage, tool });
events.emit('agent:output', { content, role });

// Stream events to WebSocket clients
events.on('*', (event) => {
  wss.clients.forEach(client => {
    client.send(JSON.stringify(event));
  });
});
```

### 3. Shared Libraries

**Source Path**: `libs/`
**Deployment**: npm packages consumed by UI and Server

**Package Dependency Hierarchy**:
```
@automaker/types (no dependencies)
    ↓
@automaker/utils
@automaker/prompts
@automaker/platform
@automaker/model-resolver
@automaker/dependency-resolver
    ↓
@automaker/git-utils
    ↓
@automaker/server
@automaker/ui
```

**Key Packages**:

| Package | Purpose | Key Exports |
|---------|---------|-------------|
| `@automaker/types` | TypeScript definitions | Feature, Settings, AgentSession, ExecuteOptions |
| `@automaker/utils` | Utilities | createLogger, classifyError, loadContextFiles, processImages |
| `@automaker/prompts` | AI prompt templates | getEnhancementPrompt, getContextPrompt |
| `@automaker/platform` | Path/process management | getFeatureDir, ensureAutomakerDir, spawnProcess |
| `@automaker/model-resolver` | Model alias resolution | resolveModelString (haiku→claude-haiku-4-5) |
| `@automaker/dependency-resolver` | Feature ordering | resolveDependencies |
| `@automaker/git-utils` | Git operations | getGitRepositoryDiffs, createWorktree, deleteWorktree |

### 4. File-Based Storage

**Technology**: JSON files on file system
**Paths**: `.automaker/` (per-project), `DATA_DIR` (global, default `./data`)

**Per-Project Storage** (`.automaker/`):
```
.automaker/
├── features/
│   └── {featureId}/
│       ├── feature.json        # Feature metadata
│       ├── agent-output.md     # AI-generated output
│       └── images/             # Screenshot attachments
├── context/                    # Context files (CLAUDE.md, etc.)
├── settings.json               # Project-specific settings
├── spec.md                     # Project specification
└── analysis.json               # Project structure analysis
```

**Global Storage** (`DATA_DIR`):
```
data/
├── settings.json               # Global settings, profiles, shortcuts
├── credentials.json            # API keys (ANTHROPIC_API_KEY, etc.)
├── sessions-metadata.json      # Agent chat session metadata
└── agent-sessions/             # Conversation histories
    └── {sessionId}.json
```

**Storage Characteristics**:
- **No Database**: All data stored as JSON files
- **File System Only**: Direct file I/O operations
- **Scalability**: Limited to single machine, local file system
- **Backup**: File-based backup strategies (tar, rsync)

## Inter-Container Communication

### UI ↔ Server

| Protocol | Direction | Purpose | Example |
|----------|-----------|---------|---------|
| HTTP REST | UI → Server | API requests | POST /api/features/create |
| WebSocket | Server → UI | Real-time events | agent:output, agent:progress |
| HTTP SSE | Server → UI | Agent streaming (alternative) | GET /api/agent/stream |

### Server ↔ Shared Libraries

| Library | Usage | Caller |
|---------|-------|--------|
| `@automaker/types` | Type imports | Both Server and UI |
| `@automaker/utils` | Logging, errors, context loading | Server only |
| `@automaker/git-utils` | Worktree operations | Server only |
| `@automaker/model-resolver` | Model alias resolution | Server only |

### Server ↔ File Storage

| Operation | Path | Purpose |
|-----------|------|---------|
| Read | `.automaker/features/{id}/feature.json` | Load feature metadata |
| Write | `.automaker/features/{id}/feature.json` | Save feature updates |
| Read | `.automaker/context/*.md` | Load context files for prompts |
| Read/Write | `DATA_DIR/settings.json` | Global settings |
| Read | `DATA_DIR/credentials.json` | API keys |
| Write | `DATA_DIR/agent-sessions/{id}.json` | Save conversation history |

## Deployment Variations

### Web Browser Deployment

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Browser   │────▶│ Vite (3007) │────▶│ Server      │
│             │◀────│ (dev only)  │     │ (3008)      │
└─────────────┘     └─────────────┘     └─────────────┘
```

**Production Web**:
```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Browser   │────▶│ Nginx/Apache │────▶│ Server      │
│             │◀────│ (reverse     │     │ (3008)      │
│             │     │  proxy)      │     │             │
└─────────────┘     └──────────────┘     └─────────────┘
```

### Electron Desktop Deployment

```
┌──────────────────────────────────────────────┐
│           Electron App                        │
│                                               │
│  ┌────────────┐         ┌────────────┐       │
│  │ Renderer   │────────▶│ Main       │       │
│  │ (React UI) │◀────────│ (Embedded  │       │
│  │            │         │  Server)   │       │
│  └────────────┘         └────────────┘       │
│                                               │
└──────────────────────────────────────────────┘
```

## Security Boundaries

### Container Trust Zones

| Container | Trust Zone | Access |
|-----------|------------|--------|
| UI Application | Untrusted (browser) | Read-only to API |
| Server Application | Trusted (localhost) | Full file system access (restricted by `ALLOWED_ROOT_DIRECTORY`) |
| Shared Libraries | Trusted | Imported by Server |
| File Storage | Trusted | Server read/write only |

### Authentication Flow

```
UI → Server: POST /api/agent/chat
Server: Check credentials.json for ANTHROPIC_API_KEY
Server → Anthropic API: Include API key in header
Anthropic API → Server: Validate and respond
Server → UI: Stream response via WebSocket
```

## Scalability Characteristics

| Aspect | Current Design | Limitation |
|--------|----------------|------------|
| **Concurrency** | Single server process | Limited to one machine |
| **Data Storage** | File-based JSON | No multi-user concurrent access |
| **WebSocket** | All clients share one server | Limited connections (~10,000 theoretical) |
| **Feature Execution** | Sequential per project | One feature executes at a time per project |
| **Worktrees** | Local file system | Requires local git repository |

## Related Documentation

- [Context Diagram](context.md) - System-level external context
- [Component Diagrams](component.md) - Detailed component breakdowns
- [Architecture Overview](../architecture-overview.md) - Architectural patterns
- [API Contracts](../../integration/api-contracts/) - REST API specifications
- [Storage Architecture](../data/storage-architecture.md) - File storage details

## Sources

- `apps/ui/package.json` - UI dependencies and scripts
- `apps/server/package.json` - Server dependencies
- `apps/server/src/index.ts` - Server initialization
- `apps/ui/src/main.tsx` - UI initialization
- `libs/` - Shared package source code
- `.architecture/design/architecture-overview.md` - Architectural analysis
