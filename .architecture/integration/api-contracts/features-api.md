# Features API

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (apps/server/src/routes/features/) -->
<!-- Status: generated -->

## Overview

The Features API manages the complete lifecycle of features - the core work items in Automaker. Features represent units of work to be implemented by AI agents.

**Base Path**: `/api/features`

## Endpoints

### POST /api/features/list

List all features for a project.

**Request**:
```json
{
  "projectPath": "/absolute/path/to/project"
}
```

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid-here",
      "title": "Add user authentication",
      "category": "in_progress",
      "description": "Implement JWT-based authentication...",
      "status": "running",
      "model": "sonnet",
      "planningMode": "spec",
      "thinkingLevel": "medium",
      "dependencies": ["feature-id-1"],
      "branchName": "feature/uuid-here",
      "startedAt": "2026-01-25T10:00:00.000Z",
      "imagePaths": [
        {
          "id": "img-uuid",
          "path": "/path/to/image.png",
          "filename": "mockup.png",
          "mimeType": "image/png"
        }
      ]
    }
  ]
}
```

**Feature Object Fields**:
- `id` (string) - Unique identifier (UUID)
- `title` (string, optional) - Human-readable title
- `titleGenerating` (boolean, optional) - Title generation in progress
- `category` (string) - Kanban column: `backlog`, `in_progress`, `waiting_approval`, `verified`
- `description` (string) - Feature description (markdown supported)
- `status` (string, optional) - Runtime status: `pending`, `running`, `completed`, `failed`
- `model` (string, optional) - Claude model alias: `opus`, `sonnet`, `haiku`
- `planningMode` (string, optional) - Planning mode: `skip`, `lite`, `spec`, `full`
- `thinkingLevel` (string, optional) - Thinking depth: `none`, `medium`, `deep`, `ultra`
- `reasoningEffort` (string, optional) - Reasoning effort: `low`, `medium`, `high`
- `dependencies` (string[], optional) - IDs of blocking features
- `priority` (number, optional) - Execution priority (higher = sooner)
- `branchName` (string, optional) - Git branch name
- `skipTests` (boolean, optional) - Skip test execution
- `requirePlanApproval` (boolean, optional) - Require human approval of plan
- `planSpec` (object, optional) - Plan generation state
- `imagePaths` (array, optional) - Attached images/screenshots
- `textFilePaths` (array, optional) - Attached text files
- `spec` (string, optional) - Generated specification
- `summary` (string, optional) - Completion summary
- `error` (string, optional) - Error message if failed
- `startedAt` (string, optional) - ISO timestamp
- `passes` (boolean, optional) - Test results
- `descriptionHistory` (array, optional) - History of description changes

---

### POST /api/features/get

Get a single feature by ID.

**Request**:
```json
{
  "projectPath": "/absolute/path/to/project",
  "featureId": "uuid-here"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "uuid-here",
    "title": "Add user authentication",
    // ... all feature fields
  }
}
```

---

### POST /api/features/create

Create a new feature.

**Request**:
```json
{
  "projectPath": "/absolute/path/to/project",
  "feature": {
    "title": "Add user authentication",
    "description": "Implement JWT-based authentication with login/logout",
    "category": "backlog",
    "model": "sonnet",
    "planningMode": "spec",
    "thinkingLevel": "medium",
    "dependencies": [],
    "imagePaths": []
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "generated-uuid",
    "title": "Add user authentication",
    // ... created feature
  }
}
```

**Events Emitted**: `feature:created`

---

### POST /api/features/update

Update an existing feature.

**Request**:
```json
{
  "projectPath": "/absolute/path/to/project",
  "featureId": "uuid-here",
  "updates": {
    "category": "in_progress",
    "status": "running"
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "uuid-here",
    // ... updated feature
  }
}
```

**Events Emitted**: `feature:updated`, `feature:statusChange` (if category changed)

---

### POST /api/features/bulk-update

Update multiple features at once.

**Request**:
```json
{
  "projectPath": "/absolute/path/to/project",
  "updates": [
    {
      "featureId": "uuid-1",
      "updates": { "category": "verified" }
    },
    {
      "featureId": "uuid-2",
      "updates": { "priority": 10 }
    }
  ]
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "updated": 2,
    "features": [ /* updated features */ ]
  }
}
```

---

### POST /api/features/delete

Delete a feature.

**Request**:
```json
{
  "projectPath": "/absolute/path/to/project",
  "featureId": "uuid-here"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "deleted": true,
    "featureId": "uuid-here"
  }
}
```

**Side Effects**:
- Deletes feature JSON file
- Removes associated images
- Cleans up worktree if active

---

### POST /api/features/bulk-delete

Delete multiple features.

**Request**:
```json
{
  "projectPath": "/absolute/path/to/project",
  "featureIds": ["uuid-1", "uuid-2", "uuid-3"]
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "deleted": 3,
    "featureIds": ["uuid-1", "uuid-2", "uuid-3"]
  }
}
```

---

### POST /api/features/agent-output

Get the AI agent output log for a feature.

**Request**:
```json
{
  "projectPath": "/absolute/path/to/project",
  "featureId": "uuid-here"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "output": "# Agent Output\n\nStarted feature execution...\n..."
  }
}
```

**Source**: `.automaker/features/{featureId}/agent-output.md`

---

### POST /api/features/raw-output

Get raw agent output (same as agent-output, legacy endpoint).

**Request/Response**: Same as `/agent-output`

---

### POST /api/features/generate-title

Generate AI-powered title for a feature based on description.

**Request**:
```json
{
  "description": "Implement JWT-based authentication with login and logout endpoints",
  "projectPath": "/absolute/path/to/project"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "title": "Add JWT Authentication with Login/Logout"
  }
}
```

**AI Model**: Uses configured default model or Sonnet

---

## Feature Lifecycle

### State Transitions

```
┌─────────┐  move to     ┌─────────────┐  complete    ┌──────────────────┐
│ backlog │──in progress─►│ in_progress │──────────────►│ waiting_approval │
└─────────┘              └─────────────┘              └──────────────────┘
                                │                              │
                                │                              │ approve
                                │ fail                         ▼
                                │                       ┌──────────┐
                                └───────────────────────►│ verified │
                                                        └──────────┘
```

### Status Values

| Category | Meaning | Typical Status |
|----------|---------|----------------|
| `backlog` | Not started | - |
| `in_progress` | Agent implementing | `pending`, `running` |
| `waiting_approval` | Awaiting review | `completed` |
| `verified` | Approved and integrated | `completed` |

## Storage

**Location**: `{projectPath}/.automaker/features/{featureId}/`

**Files**:
- `feature.json` - Feature metadata
- `agent-output.md` - AI agent execution log
- `images/` - Attached images

## Dependencies

Features with `dependencies` array cannot execute until all dependency features are `verified`.

**Dependency Resolution**: Handled by `@automaker/dependency-resolver` package

## Image Attachments

**Supported Formats**: PNG, JPG, JPEG, GIF, WEBP
**Storage**: `.automaker/features/{featureId}/images/`
**Usage**: Automatically included in agent prompt as vision input

## Text File Attachments

**Supported**: Any text file (code, markdown, etc.)
**Storage**: Copied to feature directory
**Usage**: Content included in agent prompt

## Related APIs

- [Agent API](agent-api.md) - Execute features
- [Worktree API](worktree-api.md) - Manage isolated branches
- [Auto Mode API](auto-mode-api.md) - Automated sequential execution

## Sources

- apps/server/src/routes/features/
- apps/server/src/services/feature-loader.ts
- libs/types/src/feature.ts
