# Architecture Overview

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis -->
<!-- Status: generated -->

## System Architecture

Automaker is built as an **npm workspace monorepo** with a clear separation between frontend (apps/ui), backend (apps/server), and shared libraries (libs/). The system follows **Event-Driven Architecture** with real-time WebSocket streaming, **Git Worktree Isolation** for safe AI agent execution, and a **file-based storage** approach requiring no database.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    AUTOMAKER SYSTEM                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────┐         ┌──────────────────┐        │
│  │   Frontend (UI)  │  HTTP   │  Backend Server  │        │
│  │  React + Vite +  │ ◄─────► │  Express + WS    │        │
│  │   Electron 39    │  WS     │  Node.js 22      │        │
│  └──────────────────┘         └──────────────────┘        │
│         │                              │                   │
│         │                              ▼                   │
│         │                     ┌─────────────────┐         │
│         │                     │  Shared Libs    │         │
│         └────────────────────►│  @automaker/*   │         │
│                               └─────────────────┘         │
│                                        │                   │
│                ┌───────────────────────┼───────────────┐  │
│                │                       │               │  │
│                ▼                       ▼               ▼  │
│         ┌──────────┐         ┌──────────────┐  ┌─────────┐
│         │   Git    │         │ Claude Agent │  │  File   │
│         │ Worktree │         │     SDK      │  │ Storage │
│         └──────────┘         └──────────────┘  └─────────┘
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Deployment Modes

Automaker supports two deployment modes:

1. **Electron Desktop App** (Recommended)
   - Frontend and backend bundled in single executable
   - Server runs locally on user's machine
   - Full file system access
   - Cross-platform: macOS (x64, arm64), Windows (x64), Linux (x64)

2. **Web Application**
   - Frontend served via Vite dev server or static hosting
   - Backend runs on remote server
   - Accessed via browser at `http://localhost:3007`
   - Optional Docker deployment for security

## Monorepo Structure

```
automaker/
├── apps/
│   ├── ui/              # React + Vite + Electron (Frontend)
│   │   ├── src/
│   │   │   ├── routes/              # TanStack Router file-based routing
│   │   │   ├── components/
│   │   │   │   ├── views/           # Main view components (Board, Agent, etc.)
│   │   │   │   ├── ui/              # Reusable UI components
│   │   │   │   └── features/        # Feature-specific components
│   │   │   ├── store/               # Zustand state management
│   │   │   ├── hooks/               # Custom React hooks
│   │   │   ├── lib/                 # API client, utilities
│   │   │   └── styles/              # Tailwind CSS
│   │   ├── dist-electron/           # Electron main process (built)
│   │   ├── public/                  # Static assets
│   │   └── package.json
│   │
│   └── server/          # Express + WebSocket (Backend)
│       ├── src/
│       │   ├── routes/              # Route handlers (30+ route folders)
│       │   ├── services/            # Business logic services
│       │   ├── providers/           # AI provider abstraction
│       │   ├── lib/                 # Utilities, events, auth
│       │   ├── middleware/          # Express middleware
│       │   └── index.ts             # Server entry point
│       └── package.json
│
└── libs/                # Shared Packages (@automaker/*)
    ├── types/                       # Core TypeScript definitions (no dependencies)
    ├── platform/                    # Path management, security
    ├── utils/                       # Logging, errors, image processing
    ├── spec-parser/                 # XML spec parsing
    ├── prompts/                     # AI prompt templates
    ├── model-resolver/              # Claude model alias resolution
    ├── dependency-resolver/         # Feature dependency ordering
    └── git-utils/                   # Git operations, worktree management
```

### Package Dependency Hierarchy

Strict dependency ordering ensures clean architecture:

```
@automaker/types (foundation - no dependencies)
    ↓
@automaker/platform
@automaker/utils
@automaker/spec-parser
@automaker/prompts
@automaker/model-resolver
@automaker/dependency-resolver
    ↓
@automaker/git-utils (depends on all above)
    ↓
apps/server
apps/ui
```

## Key Architectural Patterns

### 1. Event-Driven Architecture

**All server operations emit events** that stream to the frontend via WebSocket.

**Event Flow**:

```
Server Operation → EventEmitter → WebSocket → Frontend Listener → UI Update
```

**Example Events**:

- Agent lifecycle: `agent:start`, `agent:progress`, `agent:complete`, `agent:error`
- Feature status: `feature:statusChange`, `feature:update`
- Terminal output: `terminal:output`, `terminal:close`
- Auto mode: `auto-mode:start`, `auto-mode:progress`

**Implementation**: `apps/server/src/lib/events.ts`

**Key Classes**:

- `EventEmitter`: Creates event emitters with typed events
- `EventBus`: Global event bus for cross-component communication

### 2. Git Worktree Isolation

**Each feature executes in an isolated git worktree**, protecting the master branch from AI agent changes.

**Workflow**:

1. Feature moved to "In Progress"
2. Create git worktree: `git worktree add .automaker/worktrees/{featureId} -b feature/{featureId}`
3. AI agent executes in worktree directory
4. Changes contained in isolated branch
5. After approval, merge or create PR
6. Cleanup: `git worktree remove`

**Benefits**:

- Main branch protected during AI execution
- Parallel feature development (multiple worktrees)
- Easy rollback (delete worktree)
- Clean git history

**Implementation**: `@automaker/git-utils` package

### 3. Service-Oriented Backend

Backend organized into **focused services** with single responsibilities:

| Service               | Responsibility                   |
| --------------------- | -------------------------------- |
| `AgentService`        | AI agent lifecycle management    |
| `AutoModeService`     | Automated sequential execution   |
| `FeatureLoader`       | Feature CRUD operations          |
| `TerminalService`     | PTY terminal session management  |
| `SettingsService`     | Global and project settings      |
| `ClaudeUsageService`  | API usage tracking               |
| `IdeationService`     | Project analysis and suggestions |
| `PipelineService`     | Task pipeline execution          |
| `EventHistoryService` | Event logging and playback       |

**Location**: `apps/server/src/services/`

### 4. Provider Pattern (AI Abstraction)

**Extensible AI provider system** allows plugging in different LLM backends:

```typescript
// Base provider interface
interface BaseProvider {
  executeAgent(options: ExecuteOptions): Promise<void>;
  getAvailableModels(): Promise<Model[]>;
  // ... other methods
}

// Current implementations
- ClaudeProvider (Claude Agent SDK)
- CodexProvider (OpenAI Codex)
- CliProvider (Claude Code CLI)
```

**Factory Pattern**:

```typescript
const provider = ProviderFactory.getProvider('claude');
await provider.executeAgent(options);
```

**Location**: `apps/server/src/providers/`

### 5. File-Based Storage

**No database required** - all data stored as JSON/markdown files:

**Per-Project Storage** (`.automaker/` in project root):

```
.automaker/
├── features/{featureId}/
│   ├── feature.json          # Feature metadata
│   ├── agent-output.md        # AI agent output log
│   └── images/                # Attached images
├── context/                   # Context files for AI (auto-loaded)
├── worktrees/                 # Worktree metadata
├── settings.json              # Project-specific settings
└── app_spec.txt               # Project specification (XML)
```

**Global Storage** (`DATA_DIR`, default `./data`):

```
data/
├── settings.json              # Global settings, profiles, shortcuts
├── credentials.json           # API keys (encrypted)
├── sessions-metadata.json     # Chat session metadata
└── agent-sessions/{sessionId}.json  # Conversation histories
```

### 6. Real-Time Streaming

**WebSocket-based real-time updates** for:

- AI agent progress (tool usage, reasoning, completion)
- Terminal output (live shell sessions)
- Feature status changes
- Auto mode execution progress

**Protocol**:

```typescript
// Server: Emit event
eventEmitter.emit('agent:progress', {
  featureId,
  message: 'Reading file: src/app.ts',
});

// Client: Listen for event
websocket.addEventListener('message', (event) => {
  const { type, data } = JSON.parse(event.data);
  if (type === 'agent:progress') {
    updateUI(data);
  }
});
```

### 7. Context Loading

**Automatic injection of project documentation** into AI agent prompts:

1. Context files stored in `.automaker/context/`
2. Supported formats: `.md`, `.txt`, images
3. Automatically loaded and prepended to agent prompts
4. Ensures AI agents always have project-specific knowledge

**Example Context Files**:

- `coding-standards.md` - Project coding conventions
- `architecture.md` - System architecture overview
- `api-docs.md` - API endpoint documentation

**Implementation**: `@automaker/utils` package `loadContextFiles()`

## Communication Patterns

### Frontend ↔ Backend Communication

1. **REST API** (HTTP)
   - CRUD operations for features, settings, sessions
   - Configuration updates
   - File system operations
   - Base: `http://localhost:3008/api`

2. **WebSocket** (Real-time)
   - Event streaming
   - Live progress updates
   - Terminal I/O
   - Endpoint: `ws://localhost:3008`

3. **Shared File System**
   - Features stored in `.automaker/features/`
   - Settings in `.automaker/settings.json`
   - Both frontend and backend read/write directly

### State Management

**Frontend (Zustand)**:

- `app-store.ts` - App-wide state (current project, settings)
- `setup-store.ts` - Setup wizard state
- Persistence via localStorage
- Reactive updates trigger UI re-renders

**Backend (In-Memory + Files)**:

- Services maintain in-memory state
- State persisted to JSON files
- Events notify frontend of changes

## Security Architecture

### 1. Path Sandboxing

**Optional restriction** of file operations:

```bash
ALLOWED_ROOT_DIRECTORY=/path/to/projects
```

Prevents AI agents from accessing files outside approved directories.

**Implementation**: `@automaker/platform` package

### 2. Docker Isolation

**Recommended deployment** for maximum security:

```yaml
services:
  server:
    image: automaker
    volumes:
      - ./specific-project:/projects/specific-project
    # No host filesystem access by default
```

### 3. Plan Approval Gates

**Optional human review** before AI implementation:

1. Planning modes: `spec` or `full`
2. AI generates implementation plan
3. User reviews and approves
4. Execution proceeds only after approval

### 4. Authentication

**Claude Code CLI Integration**:

- Automatic detection of CLI credentials
- No API key storage in Automaker
- Fallback to manual API key configuration

**Optional API Key Protection**:

```bash
AUTOMAKER_API_KEY=secret-token
```

Requires authentication for server API access.

## Technology Stack Rationale

### Frontend Choices

| Technology      | Reason                                                 |
| --------------- | ------------------------------------------------------ |
| React 19        | Modern hooks, functional components, wide ecosystem    |
| Vite 7          | Fast HMR, instant dev server startup, optimized builds |
| Electron 39     | Cross-platform desktop with native OS integration      |
| TypeScript 5.9  | Type safety, better DX, catch errors at compile time   |
| TanStack Router | Type-safe routing, file-based, code splitting          |
| Zustand 5       | Simple, fast state management with persistence         |
| Tailwind CSS 4  | Utility-first, rapid styling, theme system             |
| Radix UI        | Accessible components, unstyled, customizable          |

### Backend Choices

| Technology       | Reason                                                   |
| ---------------- | -------------------------------------------------------- |
| Node.js 22       | JavaScript runtime, ESM support, extensive npm ecosystem |
| Express 5        | Mature HTTP framework, middleware ecosystem              |
| ws (WebSocket)   | Lightweight, battle-tested WebSocket library             |
| Claude Agent SDK | Official Anthropic SDK for autonomous agents             |
| node-pty         | PTY for terminal sessions with full shell support        |

### Shared Packages

Monorepo with shared packages ensures:

- Code reuse between frontend and backend
- Single source of truth for types
- Clear dependency boundaries
- Independent versioning and testing

## Performance Considerations

### Concurrent Execution

**Configurable parallelism** for AI agent execution:

```typescript
// Default: 3 concurrent features
MAX_CONCURRENT_EXECUTIONS = 3;
```

Prevents overwhelming system resources or hitting API rate limits.

### Incremental Builds

**Vite HMR** enables instant feedback during development:

- Fast module reload without full page refresh
- Optimized production builds with code splitting
- Tree shaking for minimal bundle sizes

### Event Throttling

**WebSocket events** throttled to prevent UI lag:

- Batch rapid updates
- Debounce terminal output
- Limit re-render frequency

## Extensibility Points

### 1. Custom AI Providers

Implement `BaseProvider` interface:

```typescript
class CustomProvider implements BaseProvider {
  async executeAgent(options: ExecuteOptions) {
    // Your implementation
  }
}

ProviderFactory.register('custom', CustomProvider);
```

### 2. Custom Routes

Add new API endpoints:

```typescript
// apps/server/src/routes/custom/index.ts
export function createCustomRoutes() {
  const router = express.Router();
  router.get('/endpoint', handler);
  return router;
}
```

### 3. Custom Views

Add new UI views via TanStack Router:

```typescript
// apps/ui/src/routes/custom.tsx
export const Route = createFileRoute('/custom')({
  component: CustomView,
});
```

### 4. Event Hooks

Subscribe to system events:

```typescript
eventEmitter.on('agent:complete', (data) => {
  // Custom logic
});
```

## Related Documentation

- [C4 Diagrams](c4/) - Detailed architecture diagrams
- [Data Schemas](data/) - Data structure documentation
- [ADRs](decisions/) - Architectural decisions
- [API Contracts](../integration/api-contracts/) - API specifications

## Sources

- apps/server/src/index.ts
- apps/ui/package.json
- apps/server/package.json
- libs/ package structure
- README.md Architecture section
