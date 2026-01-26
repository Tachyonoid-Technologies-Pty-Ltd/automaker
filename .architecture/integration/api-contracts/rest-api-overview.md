# REST API Overview

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (apps/server/src/routes/) -->
<!-- Status: generated -->

## Base URL

**Development**: `http://localhost:3008/api`
**Production**: Configurable via `PORT` and `HOSTNAME` environment variables

## Authentication

**Primary**: Claude Code CLI authentication (auto-detected)
**Optional**: API key via `AUTOMAKER_API_KEY` environment variable

See [authentication.md](../authentication.md) for details.

## Request Format

All POST endpoints expect JSON payloads with `Content-Type: application/json`.

Common request parameters:
- `projectPath` (string, required) - Absolute path to project root
- `workingDirectory` (string, optional) - Working directory for commands

## Response Format

**Success Response**:
```json
{
  "success": true,
  "data": { ... }
}
```

**Error Response**:
```json
{
  "success": false,
  "error": "Error message",
  "details": { ... }
}
```

## API Routes Overview

| Route Prefix | Purpose | Endpoints |
|--------------|---------|-----------|
| `/api/features` | Feature CRUD operations | 9 endpoints |
| `/api/agent` | AI agent execution and chat | 8 endpoints |
| `/api/worktree` | Git worktree management | 30+ endpoints |
| `/api/sessions` | Chat session management | 6 endpoints |
| `/api/settings` | Settings CRUD | 6 endpoints |
| `/api/terminal` | Terminal session management | 10+ endpoints |
| `/api/auto-mode` | Automated execution | 5 endpoints |
| `/api/github` | GitHub integration | 10+ endpoints |
| `/api/context` | Context file management | 5 endpoints |
| `/api/ideation` | Project analysis & suggestions | 6 endpoints |
| `/api/setup` | Initial project setup | 3 endpoints |
| `/api/auth` | Authentication | 3 endpoints |
| `/api/health` | Health checks | 2 endpoints |
| `/api/models` | Model information | 2 endpoints |
| `/api/workspace` | Workspace/project management | 5 endpoints |
| `/api/templates` | Template management | 4 endpoints |
| `/api/suggestions` | AI-powered suggestions | 3 endpoints |
| `/api/enhance-prompt` | Description enhancement | 1 endpoint |
| `/api/app-spec` | Spec regeneration | 2 endpoints |
| `/api/backlog-plan` | Backlog planning | 2 endpoints |
| `/api/pipeline` | Task pipeline execution | 5 endpoints |
| `/api/git` | Direct git operations | 6 endpoints |
| `/api/fs` | File system operations | 8 endpoints |
| `/api/claude` | Claude usage tracking | 3 endpoints |
| `/api/codex` | Codex integration | 5 endpoints |
| `/api/mcp` | Model Context Protocol | 4 endpoints |
| `/api/notifications` | Notification management | 3 endpoints |
| `/api/event-history` | Event log management | 3 endpoints |
| `/api/running-agents` | Active agent monitoring | 2 endpoints |

## Route Categories

### Core Feature Management

**Features** (`/api/features`) - Managing feature lifecycle
**Agent** (`/api/agent`) - AI agent execution
**Auto Mode** (`/api/auto-mode`) - Automated sequential execution
**Worktree** (`/api/worktree`) - Git isolation

### Project Management

**Workspace** (`/api/workspace`) - Project selection and management
**Context** (`/api/context`) - Context file management
**Setup** (`/api/setup`) - Project initialization
**Settings** (`/api/settings`) - Configuration

### AI Capabilities

**Sessions** (`/api/sessions`) - Chat conversations
**Ideation** (`/api/ideation`) - Project analysis
**Suggestions** (`/api/suggestions`) - AI suggestions
**Enhance Prompt** (`/api/enhance-prompt`) - Description improvement
**Pipeline** (`/api/pipeline`) - Task execution

### Development Tools

**Terminal** (`/api/terminal`) - Integrated terminal
**Git** (`/api/git`) - Git operations
**GitHub** (`/api/github`) - GitHub integration
**FS** (`/api/fs`) - File system

### System

**Auth** (`/api/auth`) - Authentication
**Health** (`/api/health`) - Health monitoring
**Models** (`/api/models`) - Model information
**Notifications** (`/api/notifications`) - User notifications

## Common Patterns

### Path Validation

Most endpoints use `validatePathParams` middleware to ensure:
- Paths are absolute
- Paths are within allowed directories (if `ALLOWED_ROOT_DIRECTORY` set)
- Paths exist (for file operations)

### Async Operations

Long-running operations (agent execution, worktree operations) return immediately and stream progress via WebSocket events.

**Pattern**:
1. POST request initiates operation
2. Response includes operation ID
3. WebSocket streams progress events
4. Final event indicates completion

### Bulk Operations

Some routes support bulk operations for efficiency:
- `/api/features/bulk-update` - Update multiple features
- `/api/features/bulk-delete` - Delete multiple features

### Error Handling

All routes use centralized error handling middleware:
- Path validation errors → 400 Bad Request
- Authentication errors → 401 Unauthorized
- Permission errors → 403 Forbidden
- Not found errors → 404 Not Found
- Server errors → 500 Internal Server Error

## Rate Limiting

No built-in rate limiting. Concurrent execution limited by:
- `maxConcurrency` setting (default: 3 features)
- Claude API rate limits (provider-dependent)

## CORS

Configurable via `CORS_ORIGIN` environment variable.

**Default**: `http://localhost:3007` (development)

## Security

### Path Sandboxing

When `ALLOWED_ROOT_DIRECTORY` is set:
- All file operations restricted to this directory
- Attempts to access outside paths return 403 Forbidden

### API Key Authentication

Optional `AUTOMAKER_API_KEY` enables API authentication:
- Requires `Authorization: Bearer <API_KEY>` header
- All endpoints protected except `/api/health`

### WebSocket Authentication

WebSocket connections require token-based authentication:
- Token generated during HTTP session
- Validated on WebSocket connection

## Detailed Endpoint Documentation

See individual route documentation:

- [Features API](features-api.md)
- [Agent API](agent-api.md)
- [Worktree API](worktree-api.md)
- [Sessions API](sessions-api.md)
- [Settings API](settings-api.md)
- [Terminal API](terminal-api.md)
- [Auto Mode API](auto-mode-api.md)
- [GitHub API](github-api.md)
- [Context API](context-api.md)
- [Ideation API](ideation-api.md)

## WebSocket Events

Real-time events streamed to clients. See [websocket-events.md](websocket-events.md).

## Sources

- apps/server/src/routes/
- apps/server/src/middleware/
- apps/server/src/lib/events.ts
- apps/server/src/index.ts
