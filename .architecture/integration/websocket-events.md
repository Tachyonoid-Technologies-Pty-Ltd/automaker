# WebSocket Events

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (apps/server/src/lib/events.ts, services/) -->
<!-- Status: generated -->

## Overview

Automaker uses WebSocket for real-time bidirectional communication between server and clients. All long-running operations stream progress events to provide live feedback.

**WebSocket Endpoint**: `ws://localhost:3008` (default)

## Connection

### Establishing Connection

```javascript
const ws = new WebSocket('ws://localhost:3008');

ws.onopen = () => {
  console.log('Connected to Automaker server');
};

ws.onmessage = (event) => {
  const { type, data } = JSON.parse(event.data);
  handleEvent(type, data);
};
```

### Authentication

WebSocket connections require token-based authentication:

1. Obtain token from HTTP session
2. Include in connection URL: `ws://localhost:3008?token=<token>`
3. Token validated on connection

**Token Generation**: Automatic during HTTP authentication

## Event Format

All events follow this structure:

```typescript
{
  type: string;        // Event type (e.g., 'agent:progress')
  data: object;        // Event-specific payload
  timestamp?: string;  // ISO 8601 timestamp
}
```

## Event Categories

### Agent Events

Events related to AI agent execution and chat sessions.

#### agent:start

Agent session started.

```json
{
  "type": "agent:start",
  "data": {
    "sessionId": "session-uuid",
    "projectPath": "/path/to/project",
    "model": "sonnet",
    "timestamp": "2026-01-25T10:00:00.000Z"
  }
}
```

#### agent:progress

Agent making progress (tool use, reasoning, etc.).

```json
{
  "type": "agent:progress",
  "data": {
    "sessionId": "session-uuid",
    "message": "Reading file: src/auth.ts",
    "stage": "tool_use",
    "tool": "read_file",
    "timestamp": "2026-01-25T10:00:05.000Z"
  }
}
```

**Stages**:
- `thinking` - Extended reasoning
- `tool_use` - Using a tool (file read/write, command execution)
- `planning` - Generating implementation plan
- `implementing` - Writing code
- `testing` - Running tests

#### agent:toolUse

Agent used a tool (file operation, command, etc.).

```json
{
  "type": "agent:toolUse",
  "data": {
    "sessionId": "session-uuid",
    "tool": "execute_command",
    "input": {
      "command": "npm test"
    },
    "output": "✓ 15 tests passed",
    "timestamp": "2026-01-25T10:00:10.000Z"
  }
}
```

**Tools**:
- `read_file` - File read
- `write_file` - File write
- `execute_command` - Shell command
- `list_directory` - Directory listing
- `search_files` - Content search

#### agent:complete

Agent session completed successfully.

```json
{
  "type": "agent:complete",
  "data": {
    "sessionId": "session-uuid",
    "summary": "Implemented login endpoint with JWT authentication",
    "duration": 45000,
    "messageCount": 12,
    "timestamp": "2026-01-25T10:05:00.000Z"
  }
}
```

#### agent:error

Agent execution failed.

```json
{
  "type": "agent:error",
  "data": {
    "sessionId": "session-uuid",
    "error": "API rate limit exceeded",
    "errorType": "rate_limit",
    "timestamp": "2026-01-25T10:00:30.000Z"
  }
}
```

**Error Types**:
- `rate_limit` - API rate limit
- `timeout` - Request timeout
- `authentication` - Auth failure
- `tool_error` - Tool execution failed
- `internal` - Server error

#### agent:stopped

Agent session stopped by user.

```json
{
  "type": "agent:stopped",
  "data": {
    "sessionId": "session-uuid",
    "reason": "user_requested",
    "timestamp": "2026-01-25T10:02:00.000Z"
  }
}
```

---

### Feature Events

Events related to feature lifecycle.

#### feature:statusChange

Feature moved between Kanban columns.

```json
{
  "type": "feature:statusChange",
  "data": {
    "featureId": "feature-uuid",
    "projectPath": "/path/to/project",
    "oldCategory": "backlog",
    "newCategory": "in_progress",
    "timestamp": "2026-01-25T10:00:00.000Z"
  }
}
```

#### feature:updated

Feature metadata updated.

```json
{
  "type": "feature:updated",
  "data": {
    "featureId": "feature-uuid",
    "projectPath": "/path/to/project",
    "updates": {
      "title": "New Title",
      "model": "opus"
    },
    "timestamp": "2026-01-25T10:00:00.000Z"
  }
}
```

#### feature:created

New feature created.

```json
{
  "type": "feature:created",
  "data": {
    "featureId": "feature-uuid",
    "projectPath": "/path/to/project",
    "feature": { /* full feature object */ },
    "timestamp": "2026-01-25T10:00:00.000Z"
  }
}
```

#### feature:deleted

Feature deleted.

```json
{
  "type": "feature:deleted",
  "data": {
    "featureId": "feature-uuid",
    "projectPath": "/path/to/project",
    "timestamp": "2026-01-25T10:00:00.000Z"
  }
}
```

---

### Plan Events

Events for plan generation and approval.

#### plan:generated

Implementation plan generated.

```json
{
  "type": "plan:generated",
  "data": {
    "featureId": "feature-uuid",
    "planContent": "# Implementation Plan\n\n## Phase 1...",
    "tasksTotal": 5,
    "timestamp": "2026-01-25T10:00:00.000Z"
  }
}
```

#### plan:approved

User approved the plan.

```json
{
  "type": "plan:approved",
  "data": {
    "featureId": "feature-uuid",
    "timestamp": "2026-01-25T10:01:00.000Z"
  }
}
```

#### plan:rejected

User rejected the plan.

```json
{
  "type": "plan:rejected",
  "data": {
    "featureId": "feature-uuid",
    "reason": "Approach too complex",
    "timestamp": "2026-01-25T10:01:00.000Z"
  }
}
```

---

### Terminal Events

Events for integrated terminal sessions.

#### terminal:output

Terminal produced output.

```json
{
  "type": "terminal:output",
  "data": {
    "terminalId": "term-uuid",
    "data": "Hello, world!\n",
    "timestamp": "2026-01-25T10:00:00.000Z"
  }
}
```

**Data**: Raw terminal output (ANSI escape codes preserved)

#### terminal:exit

Terminal process exited.

```json
{
  "type": "terminal:exit",
  "data": {
    "terminalId": "term-uuid",
    "exitCode": 0,
    "timestamp": "2026-01-25T10:00:00.000Z"
  }
}
```

#### terminal:resize

Terminal was resized.

```json
{
  "type": "terminal:resize",
  "data": {
    "terminalId": "term-uuid",
    "cols": 80,
    "rows": 24,
    "timestamp": "2026-01-25T10:00:00.000Z"
  }
}
```

---

### Auto Mode Events

Events for automated sequential execution.

#### auto-mode:start

Auto mode started.

```json
{
  "type": "auto-mode:start",
  "data": {
    "projectPath": "/path/to/project",
    "totalFeatures": 5,
    "timestamp": "2026-01-25T10:00:00.000Z"
  }
}
```

#### auto-mode:progress

Auto mode progress update.

```json
{
  "type": "auto-mode:progress",
  "data": {
    "projectPath": "/path/to/project",
    "currentFeatureId": "feature-uuid",
    "completed": 2,
    "total": 5,
    "timestamp": "2026-01-25T10:05:00.000Z"
  }
}
```

#### auto-mode:complete

Auto mode finished all features.

```json
{
  "type": "auto-mode:complete",
  "data": {
    "projectPath": "/path/to/project",
    "completed": 5,
    "failed": 0,
    "duration": 300000,
    "timestamp": "2026-01-25T10:15:00.000Z"
  }
}
```

#### auto-mode:stopped

Auto mode stopped by user.

```json
{
  "type": "auto-mode:stopped",
  "data": {
    "projectPath": "/path/to/project",
    "completed": 2,
    "remaining": 3,
    "timestamp": "2026-01-25T10:07:00.000Z"
  }
}
```

---

### Worktree Events

Events for git worktree operations.

#### worktree:created

Git worktree created.

```json
{
  "type": "worktree:created",
  "data": {
    "featureId": "feature-uuid",
    "branchName": "feature/uuid",
    "path": "/path/to/.automaker/worktrees/uuid",
    "timestamp": "2026-01-25T10:00:00.000Z"
  }
}
```

#### worktree:removed

Git worktree removed.

```json
{
  "type": "worktree:removed",
  "data": {
    "featureId": "feature-uuid",
    "branchName": "feature/uuid",
    "timestamp": "2026-01-25T10:15:00.000Z"
  }
}
```

---

### Notification Events

Events for user notifications.

#### notification:show

Display notification to user.

```json
{
  "type": "notification:show",
  "data": {
    "id": "notif-uuid",
    "title": "Feature Complete",
    "message": "Login feature has been implemented",
    "level": "success",
    "timestamp": "2026-01-25T10:05:00.000Z"
  }
}
```

**Levels**: `info`, `success`, `warning`, `error`

---

## Event Flow Examples

### Feature Execution Flow

```
1. feature:statusChange (backlog → in_progress)
2. worktree:created
3. agent:start
4. agent:progress (multiple)
5. agent:toolUse (multiple)
6. agent:complete
7. feature:statusChange (in_progress → waiting_approval)
8. notification:show ("Feature complete")
```

### Plan Approval Flow

```
1. agent:start
2. agent:progress ("Generating plan...")
3. plan:generated
4. [User reviews plan]
5. plan:approved (or plan:rejected)
6. agent:progress ("Implementing...")
7. agent:complete
```

### Terminal Session Flow

```
1. terminal:output (shell prompt)
2. [User types command]
3. terminal:output (command output)
4. terminal:output (new prompt)
5. [User exits]
6. terminal:exit
```

## Client Implementation

### Event Listener Pattern

```typescript
interface EventHandler {
  [key: string]: (data: any) => void;
}

const handlers: EventHandler = {
  'agent:progress': (data) => {
    console.log(`Agent progress: ${data.message}`);
    updateUI(data);
  },
  'agent:complete': (data) => {
    console.log('Agent finished!');
    showNotification('Success', data.summary);
  },
  'agent:error': (data) => {
    console.error('Agent error:', data.error);
    showError(data.error);
  }
};

ws.onmessage = (event) => {
  const { type, data } = JSON.parse(event.data);
  const handler = handlers[type];
  if (handler) {
    handler(data);
  }
};
```

### Reconnection Strategy

```typescript
let reconnectAttempts = 0;
const maxAttempts = 5;

function connect() {
  const ws = new WebSocket('ws://localhost:3008');

  ws.onclose = () => {
    if (reconnectAttempts < maxAttempts) {
      reconnectAttempts++;
      setTimeout(connect, 1000 * reconnectAttempts);
    }
  };

  ws.onopen = () => {
    reconnectAttempts = 0;
  };
}
```

## Performance Considerations

### Event Throttling

High-frequency events (e.g., `terminal:output`) are throttled to prevent UI lag:

- **Default**: Max 60 events/second
- **Batching**: Multiple events combined when appropriate

### Message Size

- **Max Size**: 10MB per message
- **Large Payloads**: Consider chunking or separate HTTP request

## Security

### Message Validation

All incoming messages validated for:
- Valid JSON structure
- Expected event type
- Required fields present
- Data type correctness

### Origin Checking

WebSocket connections validate origin header against `CORS_ORIGIN` configuration.

## Related Documentation

- [Agent API](api-contracts/agent-api.md) - REST API for agents
- [Terminal API](api-contracts/terminal-api.md) - Terminal management
- [Auto Mode API](api-contracts/auto-mode-api.md) - Automated execution

## Sources

- apps/server/src/lib/events.ts
- apps/server/src/services/agent-service.ts
- apps/server/src/services/auto-mode-service.ts
- apps/server/src/services/terminal-service.ts
- apps/server/src/index.ts (WebSocket setup)
