# Agent API

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (apps/server/src/routes/agent/) -->
<!-- Status: generated -->

## Overview

The Agent API manages AI-powered autonomous agents that execute features and handle chat conversations. Agents use the Claude Agent SDK for tool use, file operations, and multi-step reasoning.

**Base Path**: `/api/agent`

## Endpoints

### POST /api/agent/start

Start a new chat session with an AI agent.

**Request**:
```json
{
  "projectPath": "/absolute/path/to/project",
  "workingDirectory": "/absolute/path/to/working/dir",
  "sessionId": "session-uuid",
  "model": "sonnet",
  "thinkingLevel": "medium",
  "reasoningEffort": "medium",
  "provider": "claude",
  "profileId": "profile-uuid"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "sessionId": "session-uuid",
    "started": true
  }
}
```

**Events Emitted**:
- `agent:start` - Session started
- `agent:progress` - Tool usage, reasoning updates
- `agent:complete` - Session ended
- `agent:error` - Execution error

---

### POST /api/agent/send

Send a message to an active agent session.

**Request**:
```json
{
  "sessionId": "session-uuid",
  "message": "Can you explain the authentication flow?",
  "imagePaths": [
    "/path/to/diagram.png"
  ],
  "workingDirectory": "/absolute/path/to/project"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "messageId": "msg-uuid",
    "sent": true
  }
}
```

**Events Emitted**: Same as `/start`

**Image Support**: Automatically converted to vision input for Claude

---

### POST /api/agent/history

Get conversation history for a session.

**Request**:
```json
{
  "sessionId": "session-uuid"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "sessionId": "session-uuid",
    "messages": [
      {
        "role": "user",
        "content": [
          {
            "type": "text",
            "text": "Implement login endpoint"
          }
        ],
        "timestamp": "2026-01-25T10:00:00.000Z"
      },
      {
        "role": "assistant",
        "content": [
          {
            "type": "text",
            "text": "I'll implement the login endpoint..."
          }
        ],
        "timestamp": "2026-01-25T10:00:05.000Z"
      }
    ]
  }
}
```

**Message Format**:
- `role`: `user` | `assistant`
- `content`: Array of content blocks (text, image, tool use, tool result)
- `timestamp`: ISO 8601 timestamp

---

### POST /api/agent/stop

Stop an active agent session.

**Request**:
```json
{
  "sessionId": "session-uuid"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "sessionId": "session-uuid",
    "stopped": true
  }
}
```

**Events Emitted**: `agent:stopped`

**Effect**: Terminates Claude API request, cleans up resources

---

### POST /api/agent/clear

Clear conversation history for a session (without deleting session).

**Request**:
```json
{
  "sessionId": "session-uuid"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "sessionId": "session-uuid",
    "cleared": true
  }
}
```

**Effect**: Removes all messages, preserves session metadata

---

### POST /api/agent/model

Get information about the model being used for a session.

**Request**:
```json
{
  "sessionId": "session-uuid"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "model": "claude-sonnet-4-20250514",
    "alias": "sonnet",
    "provider": "claude",
    "supportsReasoning": true
  }
}
```

---

### POST /api/agent/queue/add

Add a message to the agent execution queue (for rate limiting).

**Request**:
```json
{
  "projectPath": "/absolute/path/to/project",
  "sessionId": "session-uuid",
  "message": "Implement feature X",
  "imagePaths": []
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "queuePosition": 2,
    "queued": true
  }
}
```

**Behavior**: Queues message if max concurrency reached, executes immediately otherwise

---

### POST /api/agent/queue/list

List all queued agent messages.

**Request**:
```json
{}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "queue": [
      {
        "sessionId": "session-uuid-1",
        "projectPath": "/path/1",
        "queuedAt": "2026-01-25T10:00:00.000Z"
      },
      {
        "sessionId": "session-uuid-2",
        "projectPath": "/path/2",
        "queuedAt": "2026-01-25T10:01:00.000Z"
      }
    ],
    "length": 2
  }
}
```

---

### POST /api/agent/queue/remove

Remove a message from the queue.

**Request**:
```json
{
  "sessionId": "session-uuid"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "removed": true,
    "sessionId": "session-uuid"
  }
}
```

---

### POST /api/agent/queue/clear

Clear the entire agent queue.

**Request**:
```json
{}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "cleared": 5,
    "queue": []
  }
}
```

---

## Agent Execution Flow

```
1. User sends message (/start or /send)
       ↓
2. AgentService receives request
       ↓
3. Check concurrency limit
       ↓
4. If limit reached → queue
   If available → execute
       ↓
5. Load context files from .automaker/context/
       ↓
6. Construct prompt with context + message
       ↓
7. Call Claude Agent SDK
       ↓
8. Stream events via WebSocket:
   - agent:progress (tool use, reasoning)
   - agent:toolUse (file read/write, commands)
   - agent:complete (finished)
       ↓
9. Save conversation to DATA_DIR/agent-sessions/
       ↓
10. Clean up resources
```

## Context Loading

**Automatic Context Injection**:

1. Scan `.automaker/context/` directory
2. Load all `.md`, `.txt`, and image files
3. Prepend to agent prompt before user message
4. Ensures agent always has project-specific knowledge

**Context File Types**:
- Markdown documentation
- Code snippets
- Architecture diagrams (as images)
- API specifications

## Tool Use

Agents can use the following tools via Claude Agent SDK:

| Tool | Purpose | Example |
|------|---------|---------|
| `read_file` | Read file contents | View source code |
| `write_file` | Create/update files | Implement feature |
| `execute_command` | Run shell commands | Run tests, git commands |
| `list_directory` | List files | Explore project structure |
| `search_files` | Search content | Find API usages |

**Tool Results**: Streamed via `agent:toolUse` events

## Planning Modes

When executing features (not chat sessions), planning mode affects agent behavior:

| Mode | Behavior |
|------|----------|
| `skip` | Direct implementation without planning |
| `lite` | Quick outline before implementation |
| `spec` | Task breakdown with approval gate |
| `full` | Phased execution with detailed planning |

**Plan Approval**: When `spec` or `full` mode and `requirePlanApproval: true`:
1. Agent generates implementation plan
2. Emits `plan:generated` event
3. Waits for user approval
4. Proceeds only after `plan:approved` event

## Thinking Levels

Extended thinking for complex problems:

| Level | Token Budget | Use Case |
|-------|--------------|----------|
| `none` | Standard | Routine tasks |
| `medium` | ~5-10k tokens | Non-trivial problems |
| `deep` | ~20-30k tokens | Complex algorithms |
| `ultra` | ~40-60k tokens | Research-level problems |

**Source**: `THINKING_TOKEN_BUDGET` in `@automaker/types`

## Providers

**Supported AI Providers**:
- `claude` - Claude Agent SDK (official Anthropic)
- `codex` - OpenAI Codex
- `cursor` - Cursor integration
- `opencode` - Open source alternatives

**Provider Selection**: Via `provider` parameter or default from settings

## Concurrency Control

**Max Concurrent Sessions**: Configurable via settings (default: 3)

**Queue Behavior**:
- Requests beyond limit enter queue
- Executed in FIFO order as slots free
- Queue persists across restarts

## Session Persistence

**Storage**: `{DATA_DIR}/agent-sessions/{sessionId}.json`

**Persisted Data**:
- Full conversation history
- Agent configuration (model, thinking level)
- Metadata (created, updated, message count)

**Resumption**: Sessions can be resumed across application restarts

## Related APIs

- [Sessions API](sessions-api.md) - Session metadata management
- [Features API](features-api.md) - Feature execution
- [Settings API](settings-api.md) - Agent configuration

## WebSocket Events

See [websocket-events.md](websocket-events.md) for real-time event specifications.

## Sources

- apps/server/src/routes/agent/
- apps/server/src/services/agent-service.ts
- apps/server/src/providers/
- @automaker/prompts package
