# Agent Session Schema

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (libs/types/src/session.ts) -->
<!-- Status: generated -->

## Overview

Agent sessions store conversation histories between users and AI agents. Each session contains messages, tool calls, and metadata for a single conversation thread.

## Storage Locations

**Session Metadata**: `{DATA_DIR}/sessions-metadata.json` (index for quick loading)

**Full Sessions**: `{DATA_DIR}/agent-sessions/{sessionId}.json` (complete conversation history)

## Session Types

### AgentSession Interface

Per `libs/types/src/session.ts:5-15`:

```typescript
interface AgentSession {
  id: string;
  name: string;
  projectPath: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  isArchived: boolean;
  isDirty?: boolean;
  tags?: string[];
}
```

### SessionListItem Interface

Per `libs/types/src/session.ts:17-19`:

```typescript
interface SessionListItem extends AgentSession {
  preview?: string; // Last message preview
}
```

## Field Reference

### Core Identity

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | ✅ | Unique session identifier (format: `session-{timestamp}-{random}`) |
| `name` | string | ✅ | User-provided or AI-generated session title |
| `projectPath` | string | ✅ | Absolute path to project directory |

### Timestamps

| Field | Type | Description |
|-------|------|-------------|
| `createdAt` | string | ISO 8601 timestamp when session was created |
| `updatedAt` | string | ISO 8601 timestamp of last message or modification |

### Metadata

| Field | Type | Description |
|-------|------|-------------|
| `messageCount` | number | Total number of messages (user + assistant) in session |
| `isArchived` | boolean | `true` if session is archived (hidden from main list) |
| `isDirty` | boolean | `true` if session has uncommitted work needing review |
| `tags` | string[] | User-defined tags for organization |

### UI-Specific

| Field | Type | Description |
|-------|------|-------------|
| `preview` | string | First ~100 characters of last message (for list display) |

## Session Creation

### CreateSessionParams

Per `libs/types/src/session.ts:21-25`:

```typescript
interface CreateSessionParams {
  name: string;
  projectPath: string;
  workingDirectory?: string;
}
```

**Process**:
1. User clicks "New Session" or sends first message
2. Server generates unique session ID
3. Creates empty session file: `agent-sessions/{id}.json`
4. Adds metadata entry to `sessions-metadata.json`
5. Returns session ID to client

## Session Updates

### UpdateSessionParams

Per `libs/types/src/session.ts:27-31`:

```typescript
interface UpdateSessionParams {
  id: string;
  name?: string;
  tags?: string[];
}
```

**Modifiable Fields**:
- `name` - User can rename session
- `tags` - User can add/remove tags
- `isArchived` - Via archive/unarchive action

**Immutable Fields**:
- `id` - Never changes
- `projectPath` - Never changes
- `createdAt` - Never changes

## Full Session File Structure

**Path**: `{DATA_DIR}/agent-sessions/{sessionId}.json`

**Content** (Claude Agent SDK format):

```json
{
  "id": "session-1706169600-abc123",
  "name": "Add user authentication",
  "projectPath": "/Users/me/projects/my-app",
  "createdAt": "2026-01-25T10:00:00.000Z",
  "updatedAt": "2026-01-25T11:30:00.000Z",
  "messageCount": 15,
  "isArchived": false,
  "isDirty": true,
  "tags": ["authentication", "backend"],
  "messages": [
    {
      "role": "user",
      "content": "Add JWT authentication to the API",
      "timestamp": "2026-01-25T10:00:00.000Z"
    },
    {
      "role": "assistant",
      "content": "I'll help you implement JWT authentication...",
      "timestamp": "2026-01-25T10:00:05.000Z",
      "toolCalls": [
        {
          "type": "read_file",
          "path": "apps/server/src/index.ts",
          "result": "..."
        }
      ]
    },
    {
      "role": "assistant",
      "content": "<thinking>Let me analyze the auth requirements...</thinking>I've analyzed...",
      "timestamp": "2026-01-25T10:01:00.000Z",
      "thinkingBlock": "Let me analyze the auth requirements..."
    }
  ]
}
```

## Message Types

### User Message

```typescript
{
  role: 'user',
  content: string,          // User's text input
  timestamp: string,        // ISO 8601
  images?: Array<{          // Attached images
    data: string,           // Base64 encoded
    mimeType: string
  }>
}
```

### Assistant Message

```typescript
{
  role: 'assistant',
  content: string,          // AI response (may include <thinking> tags)
  timestamp: string,
  toolCalls?: Array<{       // Tool invocations
    type: string,           // 'read_file', 'write_file', 'execute_command', etc.
    path?: string,
    command?: string,
    result: string
  }>,
  thinkingBlock?: string    // Extracted <thinking> content
}
```

## Session Metadata File

**Path**: `{DATA_DIR}/sessions-metadata.json`

**Purpose**: Fast index for session list UI without loading full sessions

**Structure**:

```json
{
  "version": 1,
  "sessions": [
    {
      "id": "session-1706169600-abc123",
      "name": "Add user authentication",
      "projectPath": "/Users/me/projects/my-app",
      "createdAt": "2026-01-25T10:00:00.000Z",
      "updatedAt": "2026-01-25T11:30:00.000Z",
      "messageCount": 15,
      "isArchived": false,
      "isDirty": true,
      "tags": ["authentication", "backend"],
      "preview": "I'll help you implement JWT authentication..."
    },
    {
      "id": "session-1706156000-xyz789",
      "name": "Refactor database layer",
      "projectPath": "/Users/me/projects/my-app",
      "createdAt": "2026-01-24T15:00:00.000Z",
      "updatedAt": "2026-01-24T16:00:00.000Z",
      "messageCount": 8,
      "isArchived": false,
      "isDirty": false,
      "tags": ["refactor", "database"]
    }
  ]
}
```

## Session Lifecycle

### Creation Flow

```
User clicks "New Session"
      │
      ▼
Generate session ID (session-{timestamp}-{random})
      │
      ▼
Create empty session file: agent-sessions/{id}.json
      │
      ▼
Add metadata entry to sessions-metadata.json
      │
      ▼
Return session ID to client
      │
      ▼
User sends first message → Session begins
```

### Update Flow

```
User sends message OR Agent responds
      │
      ▼
Append message to session.messages[]
      │
      ▼
Increment messageCount
      │
      ▼
Update updatedAt timestamp
      │
      ▼
Write full session file (atomic)
      │
      ▼
Update sessions-metadata.json
```

### Archive Flow

```
User clicks "Archive" on session
      │
      ▼
Set isArchived = true in session file
      │
      ▼
Update sessions-metadata.json
      │
      ▼
Remove from active session list in UI
```

## Session Organization

### Filtering

**By Project**:
- Sessions filtered by `projectPath`
- Each project shows only its sessions

**By Archive Status**:
- Active: `isArchived = false` (default view)
- Archived: `isArchived = true` (archive view)

**By Dirty State**:
- Clean: `isDirty = false` (conversation only)
- Dirty: `isDirty = true` (has uncommitted code changes)

### Tagging

**Use Cases**:
- Organize by feature: `authentication`, `database`, `ui`
- Organize by type: `bugfix`, `feature`, `refactor`
- Organize by status: `in-progress`, `completed`, `needs-review`

**Tag Management**:
- Tags stored as simple string array
- No predefined tags (user creates as needed)
- Tags shared across all sessions (no per-project tags)

## Session Search

**Searchable Fields**:
- `name` - Session title
- `tags` - All tags
- `preview` - Last message content

**Search Strategy**:
1. Load `sessions-metadata.json` (fast)
2. Filter by project, archive status
3. Apply text search on name/tags/preview
4. Load full sessions only when opened

## Performance

### Metadata vs Full Sessions

| Operation | Uses Metadata | Uses Full Session |
|-----------|---------------|-------------------|
| List sessions | ✅ Fast | ❌ Slow |
| Search by title | ✅ Fast | ❌ Slow |
| Filter by tags | ✅ Fast | ❌ Slow |
| Open session | ❌ | ✅ Required |
| Continue conversation | ❌ | ✅ Required |
| Export history | ❌ | ✅ Required |

### Scalability

**Limits**:
- **~100 sessions** - Metadata list remains fast
- **~10,000 messages per session** - Session file size manageable (~1-5 MB)
- **Beyond limits** - Consider archiving old sessions or splitting conversations

**Optimization**:
- Lazy load full sessions (only when opened)
- Cache metadata in memory
- Paginate message display in UI (show last 50, load more on scroll)

## Export/Import

### Export Session

**Format**: JSON file with full conversation

**Use Cases**:
- Backup important conversations
- Share session with team
- Document decision-making process

**Example Export**:
```bash
# API endpoint
GET /api/sessions/{id}/export

# Returns full session JSON for download
```

### Import Session

**Use Cases**:
- Restore from backup
- Import shared sessions
- Migrate from another instance

**Process**:
1. Validate session JSON format
2. Generate new session ID (to avoid conflicts)
3. Save to `agent-sessions/{newId}.json`
4. Update `sessions-metadata.json`

## Cleanup Strategy

### Automatic Cleanup

**Not Implemented** - All sessions persist indefinitely

**Future Enhancement**:
- Auto-archive sessions older than 90 days
- Delete archived sessions older than 1 year
- Configurable retention policies

### Manual Cleanup

**Current**:
1. Archive old sessions manually
2. Delete session files from `agent-sessions/`
3. Rebuild metadata from remaining sessions

**Best Practice**:
- Archive completed sessions after merging features
- Delete sessions for abandoned features
- Keep important sessions for reference

## Data Integrity

### Consistency Checks

**Session File**:
- `messageCount` matches `messages.length`
- All timestamps are valid ISO 8601
- `updatedAt` >= `createdAt`

**Metadata File**:
- All sessions in metadata have corresponding files
- All session files have metadata entries
- No duplicate session IDs

### Recovery

**Missing Metadata**:
```bash
# Rebuild metadata from session files
ls agent-sessions/*.json | while read file; do
  # Extract metadata and rebuild sessions-metadata.json
done
```

**Corrupted Session**:
- Restore from backup if available
- Otherwise, session is lost

## Related Documentation

- [Settings Schema](settings-schema.md) - Session tracking in settings
- [Storage Architecture](storage-architecture.md) - File organization
- [Agent API](../../integration/api-contracts/agent-api.md) - Session endpoints
- [Agent View](../../ux/views-overview.md#agent-view) - UI for sessions

## Sources

- libs/types/src/session.ts (AgentSession interface)
- apps/server/src/routes/agent/index.ts (Session CRUD endpoints)
- apps/ui/src/components/views/agent-view/ (Session UI)
