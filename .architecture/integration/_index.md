# Integration

Documentation of **external integrations** and **API contracts**.

## Purpose

This folder contains API documentation, integration patterns, and contracts for how Automaker communicates with external systems and between internal components.

## Contents

| Folder/File | Description | Status |
|-------------|-------------|--------|
| [api-contracts/](api-contracts/) | REST API and WebSocket event specifications | To be created |
| [external-systems.md](external-systems.md) | External system integrations | To be created |
| [authentication.md](authentication.md) | Claude Code CLI auth integration | To be created |
| [webhooks.md](webhooks.md) | WebSocket event streaming protocol | To be created |

## External Integrations

### Claude Agent SDK

**Integration**: @anthropic-ai/claude-agent-sdk
**Purpose**: AI agent execution engine
**Authentication**: Claude Code CLI credentials
**Key Features**:
- Autonomous tool use (file read/write, command execution)
- Multi-step task completion
- Real-time progress streaming

### Claude Code CLI

**Integration**: Authenticated CLI credentials
**Purpose**: API key management
**Detection**: Automatic credential discovery
**Fallback**: Manual API key configuration

### GitHub

**Integration**: GitHub CLI (gh command)
**Purpose**: Issue import, PR management
**Authentication**: GitHub OAuth via gh CLI
**Features**:
- Import issues as features
- Validate issue feasibility
- Create PRs from worktrees
- View PR status

### Git

**Integration**: Native git CLI
**Purpose**: Version control and worktree management
**Features**:
- Worktree creation/deletion
- Branch management
- Diff viewing
- Commit creation

## API Contracts

### REST API Endpoints

**Base URL**: `http://localhost:3008/api` (default)

Categories:
- `/features` - Feature CRUD operations
- `/agent` - Agent execution and control
- `/auto-mode` - Auto mode management
- `/worktree` - Worktree operations
- `/settings` - Settings CRUD
- `/terminal` - Terminal session management
- `/profiles` - AI profile management
- `/sessions` - Chat session management
- `/projects` - Project management
- `/github` - GitHub integration

### WebSocket Events

**Endpoint**: `ws://localhost:3008` (default)

Event Categories:
- Agent events (start, progress, complete, error)
- Terminal events (output, resize, close)
- Feature events (status changes)
- Auto mode events (execution progress)

## Internal Communication

### Frontend ↔ Backend

**REST**: CRUD operations, configuration
**WebSocket**: Real-time streaming, live updates
**Storage**: Shared file system (.automaker/ directory)

### Shared Package System

Dependency chain ensures clean separation:
```
@automaker/types (foundation)
    ↓
@automaker/utils, @automaker/prompts, etc.
    ↓
@automaker/git-utils
    ↓
apps/server, apps/ui
```

## Sources

- apps/server/src/routes/
- apps/server/src/lib/events.ts
- apps/ui/src/lib/api.ts
- @automaker/types package
