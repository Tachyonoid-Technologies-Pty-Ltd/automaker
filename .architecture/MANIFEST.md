# Project Manifest

## Identity

| Attribute | Value |
|-----------|-------|
| Project Name | Automaker |
| Project Code | automaker |
| Created | 2026-01-25 |
| Owner | AutoMaker-Org |
| Version | 0.13.0 |

## Description

Automaker is an autonomous AI development studio that transforms how software is built. Instead of manually writing every line of code, developers describe features on a Kanban board and watch as AI agents powered by Claude Agent SDK automatically implement them. Built as a cross-platform desktop application (and web app) using React, Vite, Electron, and Express, Automaker provides a complete workflow for managing AI agents with features like real-time streaming, git worktree isolation, plan approval, and multi-agent task execution.

**Target Users**: Software developers and teams who want to leverage agentic coding to build features 10x faster by directing AI agents rather than manually writing code.

**Primary Value Proposition**: Transform developers from manual coders into architects who orchestrate AI agents, enabling complete features to be built in days instead of weeks while maintaining code quality and safety through git worktree isolation and plan approval workflows.

## Knowledge-Base Binding

| Aspect | Knowledge-Base Path | Notes |
|--------|---------------------|-------|
| Architecture | `principles/architectural-patterns/clean-architecture.md` | Clean Architecture with service-oriented backend |
| Architecture | `principles/architectural-patterns/event-driven-architecture.md` | Event-driven with WebSocket streaming |
| Architecture | `principles/architectural-patterns/monorepo.md` | npm workspace monorepo pattern |
| Backend | `frameworks/backend/nodejs/` | Node.js + Express + TypeScript |
| Backend | `frameworks/backend/websocket.md` | Real-time WebSocket communication |
| Frontend | `frameworks/frontend/react/` | React 19 with hooks and context |
| Frontend | `frameworks/frontend/vite/` | Vite 7 build tool and dev server |
| Frontend | `frameworks/frontend/electron/` | Electron 39 desktop application |
| State Management | `frameworks/frontend/zustand/` | Zustand 5 with persistence |
| Routing | `frameworks/frontend/tanstack-router/` | File-based routing |
| Styling | `frameworks/frontend/tailwindcss/` | Tailwind CSS 4 utility-first |
| API Design | `standards/api-design/rest.md` | RESTful API endpoints |
| API Design | `standards/api-design/websocket.md` | WebSocket event protocols |
| Security | `standards/security/` | Path sandboxing, Docker isolation |
| Testing | `standards/testing/playwright.md` | E2E testing with Playwright |
| Testing | `standards/testing/vitest.md` | Unit testing with Vitest |
| AI Integration | `frameworks/ai/claude-agent-sdk.md` | Claude Agent SDK integration |
| Version Control | `tools/git/worktree.md` | Git worktree isolation pattern |

## Technology Stack

### Frontend

| Layer | Technology | Version | Notes |
|-------|------------|---------|-------|
| UI Framework | React | 19 | With hooks and functional components |
| Build Tool | Vite | 7 | Development server and production builds |
| Desktop | Electron | 39 | Cross-platform desktop app (macOS, Windows, Linux) |
| Language | TypeScript | 5.9 | Full type safety |
| Routing | TanStack Router | Latest | File-based routing |
| State | Zustand | 5 | With persistence middleware |
| Styling | Tailwind CSS | 4 | 25+ theme system |
| Components | Radix UI | Latest | Accessible primitives |
| DnD | dnd-kit | Latest | Kanban drag and drop |
| Graphs | @xyflow/react | Latest | Dependency visualization |
| Terminal | xterm.js | Latest | Integrated terminal emulator |
| Editor | CodeMirror | 6 | Code/XML syntax highlighting |
| Icons | Lucide Icons | Latest | Icon library |

### Backend

| Layer | Technology | Version | Notes |
|-------|------------|---------|-------|
| Runtime | Node.js | 22+ | ES modules, <23.0.0 |
| Framework | Express | 5 | HTTP server |
| Language | TypeScript | 5.9 | Full type safety |
| AI Agent | Claude Agent SDK | Latest | @anthropic-ai/claude-agent-sdk |
| WebSocket | ws | Latest | Real-time streaming |
| Terminal | node-pty | Latest | PTY sessions |

### Testing & Quality

| Layer | Technology | Version | Notes |
|-------|------------|---------|-------|
| E2E Testing | Playwright | Latest | Chromium browser automation |
| Unit Testing | Vitest | 4.0.16 | Fast unit test runner |
| Linting | ESLint | 9 | Code quality |
| Formatting | Prettier | 3 | Code formatting |
| Git Hooks | Husky | Latest | Pre-commit checks |

### Shared Packages (Monorepo)

| Package | Purpose | Dependencies |
|---------|---------|--------------|
| @automaker/types | Core TypeScript definitions | None (base) |
| @automaker/platform | Path management, security | @automaker/types |
| @automaker/utils | Logging, errors, image processing | @automaker/types |
| @automaker/spec-parser | XML spec parsing | @automaker/types |
| @automaker/prompts | AI prompt templates | @automaker/types |
| @automaker/model-resolver | Claude model aliases | @automaker/types |
| @automaker/dependency-resolver | Feature dependency ordering | @automaker/types |
| @automaker/git-utils | Git operations, worktrees | All above |

### Infrastructure

| Component | Technology | Notes |
|-----------|------------|-------|
| Containerization | Docker | Security-focused isolation |
| Process Management | cross-spawn, tree-kill | Cross-platform process handling |
| Sanitization | rehype-sanitize | HTML/markdown sanitization |

## Project Conventions

### Import Conventions

**Always import from shared packages, never from old paths:**

```typescript
// ✅ Correct
import type { Feature, ExecuteOptions } from '@automaker/types';
import { createLogger, classifyError } from '@automaker/utils';
import { getEnhancementPrompt } from '@automaker/prompts';
import { getFeatureDir, ensureAutomakerDir } from '@automaker/platform';
import { resolveModelString } from '@automaker/model-resolver';
import { resolveDependencies } from '@automaker/dependency-resolver';
import { getGitRepositoryDiffs } from '@automaker/git-utils';

// ❌ Never import from old paths
import { Feature } from '../services/feature-loader'; // Wrong
import { createLogger } from '../lib/logger'; // Wrong
```

### Package Dependency Chain

Packages can only depend on packages above them in the hierarchy:

```
@automaker/types (no dependencies)
    ↓
@automaker/utils, @automaker/prompts, @automaker/platform,
@automaker/model-resolver, @automaker/dependency-resolver, @automaker/spec-parser
    ↓
@automaker/git-utils
    ↓
apps/server, apps/ui
```

### Code Style

- **TypeScript**: Strict mode enabled, full type safety
- **ES Modules**: All code uses ESM imports/exports
- **Formatting**: Prettier with pre-commit hooks via Husky
- **Linting**: ESLint 9 with recommended rules
- **File Organization**: Feature-based folders in apps, single-responsibility modules in libs

### Environment Variables

- `ANTHROPIC_API_KEY` - Claude API key (or use Claude Code CLI auth)
- `PORT` - Server port (default: 3008)
- `DATA_DIR` - Global data storage (default: ./data)
- `ALLOWED_ROOT_DIRECTORY` - Security: restrict file operations
- `AUTOMAKER_MOCK_AGENT=true` - CI testing mode
- `AUTOMAKER_AUTO_LOGIN=true` - Skip login in dev (disabled in production)
- `VITE_HOSTNAME` - Frontend API hostname (default: localhost)

### Storage Conventions

**Per-Project Data** (`.automaker/` in each project):
- Feature files, images, context, worktree metadata
- Project-specific settings and specifications

**Global Data** (`DATA_DIR`, default `./data`):
- Global settings, credentials, AI profiles
- Chat session histories and metadata

## Architecture Principles

1. **Event-Driven Architecture**: All server operations emit events streamed via WebSocket
2. **Git Worktree Isolation**: Each feature executes in isolated worktree for safety
3. **Provider Pattern**: Extensible AI provider system (currently Claude)
4. **Service-Oriented**: Modular backend services (AgentService, FeatureLoader, etc.)
5. **File-Based Storage**: No database; JSON files for features and settings
6. **Real-Time Streaming**: Live progress updates via WebSocket events
7. **Context Loading**: Automatic injection of project context files into agent prompts
8. **Security First**: Path sandboxing, Docker isolation, plan approval gates

## Related Documentation

- [README.md](../README.md) - Project overview and getting started
- [CONTRIBUTING.md](../CONTRIBUTING.md) - Contribution guidelines
- [CLAUDE.md](../CLAUDE.md) - Claude Code CLI integration guide
- [docs/](../docs/) - Additional architecture and developer documentation
