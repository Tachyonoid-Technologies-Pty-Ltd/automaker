# C4 Component Diagrams: Automaker

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis + directory structure -->
<!-- Status: generated -->

## Overview

This document provides component-level diagrams for the key containers in Automaker:

1. [Server Application Components](#server-application-components)
2. [UI Application Components](#ui-application-components)
3. [Shared Libraries Components](#shared-libraries-components)

---

## Server Application Components

The Server Application (`apps/server/`) is organized into routes, services, providers, and libraries.

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                      │
│                        SERVER APPLICATION (Express + WebSocket)                      │
│                                                                                      │
├─────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │                     ROUTE LAYER                                   │              │
│   │                     (Express Routers)                             │              │
│   │                                                                   │              │
│   │  /api/features/*      - Feature CRUD, lifecycle, board view      │              │
│   │  /api/agent/*         - Agent chat, execution control            │              │
│   │  /api/auto-mode/*     - Auto-mode batch execution                │              │
│   │  /api/worktree/*      - Git worktree management                  │              │
│   │  /api/projects/*      - Project listing, creation                │              │
│   │  /api/git/*           - Git operations (status, diff, log)       │              │
│   │  /api/settings/*      - Settings CRUD                            │              │
│   │  /api/spec/*          - Project spec management                  │              │
│   │  /api/context/*       - Context file management                  │              │
│   │  /api/terminal/*      - Terminal session management              │              │
│   │  /api/analysis/*      - Project structure analysis               │              │
│   │  /api/session/*       - Agent session management                 │              │
│   │  /api/graph/*         - Feature dependency graph                 │              │
│   │  /api/providers/*     - AI provider information                  │              │
│   │  /api/health          - Health check endpoint                    │              │
│   │                                                                   │              │
│   │  Responsibilities:                                                │              │
│   │  • Parse HTTP requests                                            │              │
│   │  • Validate request parameters                                   │              │
│   │  • Call appropriate service methods                              │              │
│   │  • Return HTTP responses                                         │              │
│   │                                                                   │              │
│   └──────────────────────┬────────────────────────────────────────┘                 │
│                          │ Calls services                                            │
│                          ▼                                                           │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │                   SERVICE LAYER                                   │              │
│   │                   (Business Logic)                                │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  AgentService                                            │    │              │
│   │  │  • executeAgent() - Start agent execution                │    │              │
│   │  │  • sendMessage() - Send message to running agent         │    │              │
│   │  │  • stopExecution() - Interrupt agent                     │    │              │
│   │  │  • getHistory() - Retrieve conversation history          │    │              │
│   │  │  • Uses: Provider abstraction                            │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  AutoModeService                                         │    │              │
│   │  │  • executeAutoMode() - Batch execute features            │    │              │
│   │  │  • Resolves dependencies via @automaker/dependency-      │    │              │
│   │  │    resolver                                              │    │              │
│   │  │  • Executes features in topological order               │    │              │
│   │  │  • Uses: AgentService, FeatureLoader                    │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  FeatureLoader                                           │    │              │
│   │  │  • loadFeatures() - Read all feature.json files          │    │              │
│   │  │  • saveFeature() - Write feature.json                    │    │              │
│   │  │  • updateFeature() - Partial update                      │    │              │
│   │  │  • deleteFeature() - Remove feature and files            │    │              │
│   │  │  • Uses: @automaker/platform for paths                   │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  TerminalService                                         │    │              │
│   │  │  • createTerminal() - Spawn pty session                  │    │              │
│   │  │  • writeToTerminal() - Send input                        │    │              │
│   │  │  • resizeTerminal() - Handle resize events               │    │              │
│   │  │  • killTerminal() - Terminate session                    │    │              │
│   │  │  • Uses: node-pty                                        │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   └──────────────────────┬────────────────────────────────────────┘                 │
│                          │ Uses providers                                            │
│                          ▼                                                           │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │                  PROVIDER LAYER                                   │              │
│   │                  (AI Provider Abstraction)                        │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  ClaudeProvider (default)                               │    │              │
│   │  │  • Uses: @anthropic-ai/agent-sdk                        │    │              │
│   │  │  • Streaming responses via SSE                          │    │              │
│   │  │  • Tool use: read_file, write_file, execute_command     │    │              │
│   │  │  • Models: opus-4-5, sonnet-4, haiku-4-5                │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  CodexProvider (experimental)                            │    │              │
│   │  │  • Uses: OpenAI API                                      │    │              │
│   │  │  • GPT-4 code generation                                 │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  OpenRouterProvider (experimental)                       │    │              │
│   │  │  • Uses: OpenRouter API                                  │    │              │
│   │  │  • Multi-model access                                    │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │                    LIBRARY LAYER                                  │              │
│   │                    (Server Utilities)                             │              │
│   │                                                                   │              │
│   │  lib/events.ts                                                    │              │
│   │  • createEventEmitter() - Factory for event streaming            │              │
│   │  • Mitt-based event bus                                          │              │
│   │  • WebSocket broadcast integration                               │              │
│   │                                                                   │              │
│   │  lib/auth.ts                                                      │              │
│   │  • loadCredentials() - Read credentials.json                     │              │
│   │  • getApiKey() - Resolve API key (file or env or Claude CLI)     │              │
│   │  • validateApiKey() - Check format                               │              │
│   │                                                                   │              │
│   │  lib/worktree-meta.ts                                             │              │
│   │  • getWorktreeMetadata() - Read worktree info                    │              │
│   │  • saveWorktreeMetadata() - Write worktree info                  │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

### Server Component Interactions

```
HTTP Request (from UI)
    │
    ▼
┌───────────┐
│  Router   │ - Parse request, validate params
└─────┬─────┘
      │
      ▼
┌───────────┐
│  Service  │ - Business logic, orchestration
└─────┬─────┘
      │
      ├─────▶ Provider (AI execution)
      │
      ├─────▶ @automaker/git-utils (Git operations)
      │
      ├─────▶ @automaker/utils (Logging, context loading)
      │
      └─────▶ File System (Read/write feature.json)
      │
      ▼
EventEmitter
      │
      ▼
WebSocket Broadcast
      │
      ▼
UI Clients (real-time updates)
```

---

## UI Application Components

The UI Application (`apps/ui/`) uses React with file-based routing and Zustand state management.

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                      │
│                   UI APPLICATION (React + Vite + TanStack Router)                    │
│                                                                                      │
├─────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │                   ROUTING LAYER                                   │              │
│   │                   (TanStack Router)                               │              │
│   │                                                                   │              │
│   │  routes/                                                          │              │
│   │  ├── _layout.tsx          - Root layout with navigation          │              │
│   │  ├── index.tsx            - Setup wizard (first run)             │              │
│   │  ├── board.tsx            - Kanban board view                    │              │
│   │  ├── agent.tsx            - Agent chat interface                 │              │
│   │  ├── spec.tsx             - Project specification editor         │              │
│   │  ├── context.tsx          - Context file management              │              │
│   │  ├── settings.tsx         - Settings panel                       │              │
│   │  ├── terminal.tsx         - Terminal emulator                    │              │
│   │  ├── graph.tsx            - Feature dependency graph             │              │
│   │  ├── analysis.tsx         - Project structure analysis           │              │
│   │  └── sessions.tsx         - Agent session history                │              │
│   │                                                                   │              │
│   │  Responsibilities:                                                │              │
│   │  • File-based routing                                            │              │
│   │  • Route-level code splitting                                    │              │
│   │  • Route params and search params                                │              │
│   │                                                                   │              │
│   └──────────────────────┬────────────────────────────────────────┘                 │
│                          │ Renders views                                             │
│                          ▼                                                           │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │                    VIEW LAYER                                     │              │
│   │                    (React Components)                             │              │
│   │                                                                   │              │
│   │  components/views/                                                │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  BoardView                                               │    │              │
│   │  │  • KanbanBoard component (columns: backlog, in-progress, │    │              │
│   │  │    waiting-approval, verified)                           │    │              │
│   │  │  • FeatureCard component (drag-drop, context menu)       │    │              │
│   │  │  • CreateFeatureDialog component                         │    │              │
│   │  │  • Uses: app-store for features state                    │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  AgentView                                               │    │              │
│   │  │  • MessageList component (conversation history)          │    │              │
│   │  │  • MessageInput component (chat interface)               │    │              │
│   │  │  • ToolUseDisplay component (show file ops, commands)    │    │              │
│   │  │  • Uses: WebSocket for real-time streaming               │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  SpecView                                                │    │              │
│   │  │  • PlanDisplay component (show plan before approval)     │    │              │
│   │  │  • PlanApprovalButtons component                         │    │              │
│   │  │  • SpecEditor component (markdown editor)                │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  SettingsView                                            │    │              │
│   │  │  • ThemeSelector (40+ themes)                            │    │              │
│   │  │  • KeyboardShortcuts editor                              │    │              │
│   │  │  • ProfileManager (AI profiles with phase models)        │    │              │
│   │  │  • APIKeyInput                                           │    │              │
│   │  │  • Uses: app-store for settings                          │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  TerminalView                                            │    │              │
│   │  │  • XTerm.js integration                                  │    │              │
│   │  │  • WebSocket-based terminal streaming                    │    │              │
│   │  │  • Resize handling                                       │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   │  ┌─────────────────────────────────────────────────────────┐    │              │
│   │  │  GraphView                                               │    │              │
│   │  │  • D3.js or Cytoscape visualization                      │    │              │
│   │  │  • Feature dependency graph                              │    │              │
│   │  │  • Interactive node selection                            │    │              │
│   │  └─────────────────────────────────────────────────────────┘    │              │
│   │                                                                   │              │
│   └──────────────────────┬────────────────────────────────────────┘                 │
│                          │ Uses stores, hooks, lib                                   │
│                          ▼                                                           │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │                   STATE MANAGEMENT                                │              │
│   │                   (Zustand Stores)                                │              │
│   │                                                                   │              │
│   │  store/app-store.ts                                               │              │
│   │  • Features state (loaded from server)                            │              │
│   │  • Project state (current project path)                           │              │
│   │  • Settings state (themes, shortcuts, profiles)                   │              │
│   │  • UI state (sidebar, modals)                                     │              │
│   │  • Persistence: localStorage                                      │              │
│   │                                                                   │              │
│   │  store/setup-store.ts                                             │              │
│   │  • Setup wizard state (steps, API key, project selection)         │              │
│   │  • First-run experience                                           │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │                    HOOKS LAYER                                    │              │
│   │                    (Custom React Hooks)                           │              │
│   │                                                                   │              │
│   │  hooks/                                                           │              │
│   │  • useWebSocket() - WebSocket connection management              │              │
│   │  • useFeatures() - Feature loading and updates                   │              │
│   │  • useSettings() - Settings CRUD operations                      │              │
│   │  • useKeyboardShortcuts() - Global keyboard handler              │              │
│   │  • useTheme() - Theme switching                                  │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │                    LIBRARY LAYER                                  │              │
│   │                    (UI Utilities)                                 │              │
│   │                                                                   │              │
│   │  lib/api-client.ts                                                │              │
│   │  • fetch wrappers for all API endpoints                          │              │
│   │  • Error handling                                                │              │
│   │  • Base URL configuration (VITE_HOSTNAME)                        │              │
│   │                                                                   │              │
│   │  lib/websocket.ts                                                 │              │
│   │  • WebSocket connection factory                                  │              │
│   │  • Event type parsing                                            │              │
│   │  • Reconnection logic                                            │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

### UI Component Data Flow

```
User Action
    │
    ▼
View Component
    │
    ├─────▶ Zustand Store (update local state)
    │
    ├─────▶ API Client (HTTP request to server)
    │           │
    │           ▼
    │       Server processes
    │           │
    │           ▼
    │       WebSocket event emitted
    │
    ▼
WebSocket Hook (receives event)
    │
    ▼
Zustand Store (update state)
    │
    ▼
View Component (re-render with new data)
```

---

## Shared Libraries Components

The Shared Libraries (`libs/`) provide reusable functionality for both UI and Server.

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                      │
│                        SHARED LIBRARIES (@automaker/*)                               │
│                                                                                      │
├─────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │   @automaker/types (NO DEPENDENCIES)                             │              │
│   │                                                                   │              │
│   │   src/feature.ts                                                  │              │
│   │   • Feature interface (20+ fields)                                │              │
│   │   • FeatureCategory, PlanningMode, ThinkingLevel enums           │              │
│   │                                                                   │              │
│   │   src/settings.ts                                                 │              │
│   │   • Settings interface (themes, shortcuts, profiles)             │              │
│   │   • Credentials interface                                        │              │
│   │   • KeyboardShortcut interface                                   │              │
│   │                                                                   │              │
│   │   src/session.ts                                                  │              │
│   │   • AgentSession interface                                       │              │
│   │   • Message, ToolUse interfaces                                  │              │
│   │                                                                   │              │
│   │   src/execute-options.ts                                          │              │
│   │   • ExecuteOptions interface (model, planning mode, thinking)    │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │   @automaker/utils                                               │              │
│   │                                                                   │              │
│   │   src/logger.ts                                                   │              │
│   │   • createLogger() - Winston-based logger factory                │              │
│   │   • Log levels: error, warn, info, debug                         │              │
│   │   • File and console transports                                  │              │
│   │                                                                   │              │
│   │   src/errors.ts                                                   │              │
│   │   • ErrorCategory enum                                           │              │
│   │   • classifyError() - Categorize errors for user display         │              │
│   │                                                                   │              │
│   │   src/context-loader.ts                                           │              │
│   │   • loadContextFiles() - Read .automaker/context/*.md            │              │
│   │   • Inject context into agent prompts                            │              │
│   │                                                                   │              │
│   │   src/image-processor.ts                                          │              │
│   │   • processImages() - Convert images to base64                   │              │
│   │   • Used for screenshot attachments in features                  │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │   @automaker/prompts                                             │              │
│   │                                                                   │              │
│   │   src/enhancement-prompt.ts                                       │              │
│   │   • getEnhancementPrompt() - Main agent prompt template          │              │
│   │   • Includes: feature description, context files, git diffs      │              │
│   │                                                                   │              │
│   │   src/context-prompt.ts                                           │              │
│   │   • getContextPrompt() - Context file injection template         │              │
│   │                                                                   │              │
│   │   src/planning-prompt.ts                                          │              │
│   │   • getPlanningPrompt() - Planning mode prompt variations        │              │
│   │   • skip, lite, spec, full modes                                 │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │   @automaker/platform                                            │              │
│   │                                                                   │              │
│   │   src/paths.ts                                                    │              │
│   │   • getFeatureDir() - .automaker/features/{id}                   │              │
│   │   • getContextDir() - .automaker/context/                        │              │
│   │   • getWorktreeDir() - .automaker/worktrees/{id}                 │              │
│   │   • ensureAutomakerDir() - Create .automaker/ if missing         │              │
│   │                                                                   │              │
│   │   src/security.ts                                                 │              │
│   │   • isPathAllowed() - Check against ALLOWED_ROOT_DIRECTORY       │              │
│   │   • Path traversal protection                                    │              │
│   │                                                                   │              │
│   │   src/process.ts                                                  │              │
│   │   • spawnProcess() - Safe process spawning                       │              │
│   │   • Used for git commands, shell commands                        │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │   @automaker/model-resolver                                      │              │
│   │                                                                   │              │
│   │   src/index.ts                                                    │              │
│   │   • resolveModelString() - Convert alias to full model ID        │              │
│   │   • haiku → claude-haiku-4-5-20250514                            │              │
│   │   • sonnet → claude-sonnet-4-20250514                            │              │
│   │   • opus → claude-opus-4-5-20251101                              │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │   @automaker/dependency-resolver                                 │              │
│   │                                                                   │              │
│   │   src/index.ts                                                    │              │
│   │   • resolveDependencies() - Topological sort of features         │              │
│   │   • Used by auto-mode to determine execution order               │              │
│   │   • Detects circular dependencies                                │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
│                                                                                      │
│   ┌──────────────────────────────────────────────────────────────────┐              │
│   │                                                                   │              │
│   │   @automaker/git-utils                                           │              │
│   │                                                                   │              │
│   │   src/worktree.ts                                                 │              │
│   │   • createWorktree() - git worktree add                          │              │
│   │   • deleteWorktree() - git worktree remove                       │              │
│   │   • listWorktrees() - git worktree list                          │              │
│   │                                                                   │              │
│   │   src/diff.ts                                                     │              │
│   │   • getGitRepositoryDiffs() - git diff in worktree               │              │
│   │   • Used to inject current changes into agent context            │              │
│   │                                                                   │              │
│   │   src/operations.ts                                               │              │
│   │   • getGitStatus() - git status                                  │              │
│   │   • getGitLog() - git log                                        │              │
│   │   • commitChanges() - git add && git commit                      │              │
│   │   • mergeToBranch() - Merge worktree changes to development             │              │
│   │                                                                   │              │
│   └───────────────────────────────────────────────────────────────┘                 │
│                                                                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

### Shared Library Dependency Chain

```
@automaker/types (foundation, no dependencies)
    ↓
┌───────────────────────────────────────────────────────────────┐
│                                                               │
│  @automaker/utils         @automaker/prompts                  │
│  @automaker/platform      @automaker/model-resolver           │
│                          @automaker/dependency-resolver       │
│                                                               │
└───────────────────────┬───────────────────────────────────────┘
                        ↓
            @automaker/git-utils
                        ↓
        ┌───────────────┴───────────────┐
        │                               │
    @automaker/server          @automaker/ui
```

## Cross-Cutting Concerns

### Logging

```
All Components
    │
    ▼
@automaker/utils createLogger()
    │
    ├─────▶ Console transport (development)
    │
    └─────▶ File transport (production)
```

### Error Handling

```
Component throws error
    │
    ▼
@automaker/utils classifyError()
    │
    ├─────▶ ErrorCategory.AGENT (AI-related)
    ├─────▶ ErrorCategory.GIT (Git operations)
    ├─────▶ ErrorCategory.FILE (File I/O)
    ├─────▶ ErrorCategory.NETWORK (API calls)
    └─────▶ ErrorCategory.UNKNOWN
    │
    ▼
User-friendly error message displayed
```

### Event Streaming

```
Server Operation
    │
    ▼
createEventEmitter() (lib/events.ts)
    │
    ▼
Event emitted (agent:output, agent:progress, etc.)
    │
    ▼
WebSocket broadcast
    │
    ▼
UI WebSocket hook receives event
    │
    ▼
Zustand store updated
    │
    ▼
React component re-renders
```

## Related Documentation

- [Context Diagram](context.md) - System-level context
- [Container Diagram](container.md) - Container-level structure
- [Architecture Overview](../architecture-overview.md) - Architectural patterns
- [API Contracts](../../integration/api-contracts/) - REST API details

## Sources

- `apps/server/src/` - Server directory structure and source files
- `apps/ui/src/` - UI directory structure and source files
- `libs/` - Shared library source files
- Package.json files for dependency analysis
- `.architecture/design/architecture-overview.md` - Architectural patterns
