# Feature Schema

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (libs/types/src/feature.ts) -->
<!-- Status: generated -->

## Overview

Features are the primary unit of work in Automaker. Each feature is stored as a JSON file in `.automaker/features/{featureId}/feature.json` with associated images and text files in the same directory.

## JSON Schema

### Feature Interface

Per `libs/types/src/feature.ts:35-71`:

```typescript
interface Feature {
  id: string;
  title?: string;
  titleGenerating?: boolean;
  category: string;
  description: string;
  passes?: boolean;
  priority?: number;
  status?: string;
  dependencies?: string[];
  spec?: string;
  model?: string;
  imagePaths?: Array<string | FeatureImagePath | { path: string; [key: string]: unknown }>;
  textFilePaths?: FeatureTextFilePath[];
  branchName?: string;
  skipTests?: boolean;
  thinkingLevel?: ThinkingLevel;
  reasoningEffort?: ReasoningEffort;
  planningMode?: PlanningMode;
  requirePlanApproval?: boolean;
  planSpec?: {
    status: 'pending' | 'generating' | 'generated' | 'approved' | 'rejected';
    content?: string;
    version: number;
    generatedAt?: string;
    approvedAt?: string;
    reviewedByUser: boolean;
    tasksCompleted?: number;
    tasksTotal?: number;
  };
  error?: string;
  summary?: string;
  startedAt?: string;
  descriptionHistory?: DescriptionHistoryEntry[];
  [key: string]: unknown; // Extensibility
}
```

## Field Reference

### Core Identity

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | ✅ | Unique identifier (UUID) for the feature |
| `title` | string | Optional | User-provided or AI-generated feature title |
| `titleGenerating` | boolean | Optional | `true` while AI is generating title |
| `category` | string | ✅ | Kanban column: `backlog`, `in_progress`, `waiting_approval`, `verified` |
| `description` | string | ✅ | Full feature description (markdown supported) |

### Status & Priority

| Field | Type | Description |
|-------|------|-------------|
| `passes` | boolean | `true` if tests passed, `false` if failed |
| `priority` | number | User-assigned priority (higher = more important) |
| `status` | string | Execution status: `pending`, `running`, `completed`, `failed`, `verified` |

### Relationships

| Field | Type | Description |
|-------|------|-------------|
| `dependencies` | string[] | Array of feature IDs that must be completed first |

### Execution Configuration

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `model` | string | Global default | AI model alias: `haiku`, `sonnet`, `opus`, or provider-specific ID |
| `planningMode` | PlanningMode | `skip` | Planning approach: `skip`, `lite`, `spec`, `full` |
| `requirePlanApproval` | boolean | `false` | If `true`, user must approve plan before execution |
| `thinkingLevel` | ThinkingLevel | `none` | Extended thinking: `none`, `low`, `medium`, `high`, `ultrathink` |
| `reasoningEffort` | ReasoningEffort | `none` | Codex reasoning: `none`, `low`, `medium`, `high` |
| `skipTests` | boolean | `true` | If `true`, skip test execution after implementation |

### Git Worktree

| Field | Type | Description |
|-------|------|-------------|
| `branchName` | string | Name of feature branch (derived worktree path: `.automaker/worktrees/{featureId}`) |
| | | `undefined` = use current worktree |

### Plan Specification

| Field | Type | Description |
|-------|------|-------------|
| `planSpec` | object | AI-generated plan details (only when `planningMode` = `spec` or `full`) |
| `planSpec.status` | string | `pending`, `generating`, `generated`, `approved`, `rejected` |
| `planSpec.content` | string | Markdown plan content |
| `planSpec.version` | number | Plan version counter |
| `planSpec.generatedAt` | string | ISO timestamp of generation |
| `planSpec.approvedAt` | string | ISO timestamp of user approval |
| `planSpec.reviewedByUser` | boolean | Whether user reviewed the plan |
| `planSpec.tasksCompleted` | number | Number of tasks completed in multi-agent execution |
| `planSpec.tasksTotal` | number | Total number of tasks in plan |

### Execution Results

| Field | Type | Description |
|-------|------|-------------|
| `error` | string | Error message if execution failed |
| `summary` | string | AI-generated summary of work completed |
| `startedAt` | string | ISO timestamp when execution began |

### Attachments

| Field | Type | Description |
|-------|------|-------------|
| `imagePaths` | array | Attached images (screenshots, diagrams, mockups) |
| | | Can be: string path, `FeatureImagePath` object, or generic object with `path` |
| `textFilePaths` | array | Attached text files (specs, examples, reference docs) |

### Description History

| Field | Type | Description |
|-------|------|-------------|
| `descriptionHistory` | array | History of all description changes |
| `descriptionHistory[].description` | string | Description text at this version |
| `descriptionHistory[].timestamp` | string | ISO timestamp of change |
| `descriptionHistory[].source` | string | `initial`, `enhance`, `edit` |
| `descriptionHistory[].enhancementMode` | string | If source=`enhance`: `improve`, `technical`, `simplify`, `acceptance`, `ux-reviewer` |

## Attachment Schemas

### FeatureImagePath

```typescript
interface FeatureImagePath {
  id: string;
  path: string;
  filename: string;
  mimeType: string;
  [key: string]: unknown;
}
```

### FeatureTextFilePath

```typescript
interface FeatureTextFilePath {
  id: string;
  path: string;
  filename: string;
  mimeType: string;
  content: string; // Text content of the file
  [key: string]: unknown;
}
```

## Example feature.json

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Add user authentication",
  "category": "in_progress",
  "description": "Implement JWT-based authentication with refresh tokens...",
  "model": "sonnet",
  "planningMode": "spec",
  "requirePlanApproval": true,
  "thinkingLevel": "medium",
  "dependencies": ["550e8400-e29b-41d4-a716-446655440001"],
  "branchName": "feature/550e8400-e29b-41d4-a716-446655440000",
  "skipTests": false,
  "planSpec": {
    "status": "approved",
    "content": "## Implementation Plan\n\n1. Create authentication service\n2. Add JWT middleware...",
    "version": 1,
    "generatedAt": "2026-01-25T10:00:00Z",
    "approvedAt": "2026-01-25T10:05:00Z",
    "reviewedByUser": true,
    "tasksCompleted": 2,
    "tasksTotal": 5
  },
  "startedAt": "2026-01-25T10:05:30Z",
  "imagePaths": [
    {
      "id": "img-1",
      "path": ".automaker/features/550e8400-e29b-41d4-a716-446655440000/images/login-mockup.png",
      "filename": "login-mockup.png",
      "mimeType": "image/png"
    }
  ],
  "descriptionHistory": [
    {
      "description": "Add login",
      "timestamp": "2026-01-25T09:00:00Z",
      "source": "initial"
    },
    {
      "description": "Implement JWT-based authentication with refresh tokens...",
      "timestamp": "2026-01-25T09:30:00Z",
      "source": "enhance",
      "enhancementMode": "technical"
    }
  ]
}
```

## File System Layout

```
.automaker/features/{featureId}/
├── feature.json          # Feature metadata
├── agent-output.md       # Agent execution log (created after run)
└── images/              # Attached images
    ├── screenshot1.png
    └── diagram.jpg
```

## Lifecycle States

### Category (Kanban Column)

1. **backlog** - Not started, can be configured
2. **in_progress** - Agent actively executing
3. **waiting_approval** - Completed, awaiting user review
4. **verified** - Approved, ready to merge

### Status (Execution State)

1. **pending** - Queued for execution
2. **running** - Agent actively working
3. **completed** - Execution finished successfully
4. **failed** - Execution encountered error
5. **verified** - User approved changes

## Validation Rules

**Required Fields**:
- `id` - Must be unique UUID
- `category` - Must be valid Kanban column name
- `description` - Must be non-empty

**Dependencies**:
- All IDs in `dependencies[]` must reference existing features
- Circular dependencies are detected and blocked

**Planning**:
- `planSpec` only exists when `planningMode` is `spec` or `full`
- `requirePlanApproval` only applies when `planningMode` is `spec` or `full`

**Model**:
- Must be valid model alias or provider-specific ID
- Validates against available models from settings

## Type Definitions

### PlanningMode

`'skip' | 'lite' | 'spec' | 'full'`

### ThinkingLevel

`'none' | 'low' | 'medium' | 'high' | 'ultrathink'`

### ReasoningEffort

`'none' | 'low' | 'medium' | 'high'`

### FeatureStatus

`'pending' | 'running' | 'completed' | 'failed' | 'verified'`

## Related Documentation

- [Domain Model](../../business/domain-model.md) - Feature entity relationships
- [Features API](../../integration/api-contracts/features-api.md) - CRUD operations
- [Feature Lifecycle User Flow](../../ux/user-flows/feature-lifecycle.md) - Complete workflow

## Sources

- libs/types/src/feature.ts
- apps/server/src/services/feature-loader.ts
