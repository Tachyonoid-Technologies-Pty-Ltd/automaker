# Storage Architecture

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis + CLAUDE.md -->
<!-- Status: generated -->

## Overview

Automaker uses a **file-based storage architecture** with no database. All data is stored as JSON files in two primary locations:

1. **Per-Project Data** - `.automaker/` directory in each project
2. **Global Data** - `DATA_DIR` (default: `./data/`)

## Storage Hierarchy

```
┌──────────────────────────────────────────────────────────────────┐
│  PROJECT STORAGE (.automaker/)                                   │
│  • Feature metadata and execution logs                           │
│  • Context files for AI agents                                   │
│  • Project-specific settings                                     │
│  • Project specification                                         │
│  • Analysis cache                                                │
│  • Worktrees (git isolation)                                     │
├──────────────────────────────────────────────────────────────────┤
│  GLOBAL STORAGE (DATA_DIR)                                       │
│  • Global settings and preferences                               │
│  • API credentials                                               │
│  • Chat session metadata                                         │
│  • Agent conversation histories                                  │
│  • Project registry                                              │
└──────────────────────────────────────────────────────────────────┘
```

## Per-Project Storage (.automaker/)

**Location**: `{projectPath}/.automaker/`

**Purpose**: Project-specific data that travels with the project repository

**Git**: Add `.automaker/` to `.gitignore` (contains generated content and secrets)

### Directory Structure

Per CLAUDE.md:

```
.automaker/
├── features/                    # Feature storage
│   └── {featureId}/
│       ├── feature.json         # Feature metadata
│       ├── agent-output.md      # Agent execution log
│       └── images/              # Attached images
│           ├── screenshot1.png
│           └── diagram.jpg
├── context/                     # Context files for agents
│   ├── CLAUDE.md               # Project instructions
│   ├── coding-standards.md     # Standards and conventions
│   ├── architecture.md         # Architecture documentation
│   └── examples/               # Example code
├── settings.json                # Project-specific settings
├── spec.md                      # Project specification
├── analysis.json                # Project structure analysis cache
└── worktrees/                   # Git worktrees (feature isolation)
    └── {featureId}/             # One worktree per feature
```

### Features Directory

**Path**: `.automaker/features/`

**Structure**:
```
features/
└── 550e8400-e29b-41d4-a716-446655440000/
    ├── feature.json          # Feature metadata (required)
    ├── agent-output.md       # Agent execution log (created after run)
    └── images/              # Attached images (optional)
        ├── mockup.png
        └── diagram.jpg
```

**Files**:
- `feature.json` - Core feature data (see [Feature Schema](feature-schema.md))
- `agent-output.md` - Markdown log of agent execution (tool calls, thinking, output)
- `images/` - Visual attachments (screenshots, mockups, diagrams)

**Naming Convention**:
- Feature ID: UUID v4 format (`550e8400-e29b-41d4-a716-446655440000`)
- Image files: Original filename preserved
- Output: Always `agent-output.md`

### Context Directory

**Path**: `.automaker/context/`

**Purpose**: Files automatically loaded into every agent prompt for this project

**Supported Formats**:
- Markdown (.md) - Documentation, coding standards, examples
- Text (.txt) - Plain text notes
- Images (PNG, JPG) - Diagrams, architecture visuals, screenshots
- Code files - Reference implementations

**Common Files**:
- `CLAUDE.md` - Project-specific instructions for Claude Code
- `coding-standards.md` - Code style and conventions
- `architecture.md` - System architecture overview
- `api-contracts.md` - API specifications
- `testing-guide.md` - Testing requirements

**Loading Mechanism**:
Per `@automaker/utils` - `loadContextFiles()`:
1. Scans `.automaker/context/` recursively
2. Reads all supported file types
3. Injects into agent system prompt
4. Images converted to base64 for multimodal models

### Worktrees Directory

**Path**: `.automaker/worktrees/`

**Purpose**: Git worktree directories for isolated feature development

**Structure**:
```
worktrees/
└── {featureId}/               # Full git worktree
    ├── .git                   # Git metadata (linked to main repo)
    ├── apps/
    ├── libs/
    └── ... (full source tree)
```

**Isolation Benefits**:
- No branch switching in main worktree
- Parallel feature development
- Main branch always available
- Clean separation of work

**Lifecycle**:
1. Created when feature moves to "In Progress"
2. Used as working directory for agent execution
3. Deleted after merge or feature cancellation

### Settings File

**Path**: `.automaker/settings.json`

**Schema**: See [Settings Schema - Project Settings](settings-schema.md#project-settings)

**Purpose**: Project-specific overrides (theme, models, worktree preferences)

**Example**:
```json
{
  "version": 1,
  "theme": "nord",
  "useWorktrees": true,
  "boardBackground": {
    "imagePath": "board-bg.jpg",
    "cardOpacity": 0.95
  }
}
```

### Specification File

**Path**: `.automaker/spec.md`

**Format**: Markdown

**Purpose**: High-level project specification (goals, features, architecture)

**Content**:
- Project overview and goals
- User personas
- Feature list
- Technical requirements
- Architecture decisions
- Success criteria

**Generation**: AI-generated from codebase analysis or user input

### Analysis Cache

**Path**: `.automaker/analysis.json`

**Purpose**: Cached project structure analysis

**Content**:
```json
{
  "timestamp": "2026-01-25T10:00:00Z",
  "structure": {
    "directories": ["apps", "libs", "docs"],
    "entryPoints": ["apps/ui/src/main.tsx", "apps/server/src/index.ts"],
    "frameworks": ["React", "Express", "Vite"]
  },
  "dependencies": { ... },
  "metrics": {
    "fileCount": 250,
    "linesOfCode": 50000
  }
}
```

**Usage**: Speeds up project analysis, ideation, spec generation

## Global Storage (DATA_DIR)

**Location**: Configurable via `DATA_DIR` environment variable (default: `./data/`)

**Purpose**: User-level data that persists across projects

**Git**: Never commit `DATA_DIR` contents (contains credentials)

### Directory Structure

```
data/
├── settings.json               # Global settings
├── credentials.json            # API keys (sensitive)
├── sessions-metadata.json      # Chat session index
└── agent-sessions/            # Conversation histories
    ├── session-abc-123.json
    └── session-xyz-789.json
```

### Global Settings

**Path**: `{DATA_DIR}/settings.json`

**Schema**: See [Settings Schema - Global Settings](settings-schema.md#global-settings)

**Purpose**: User preferences, project registry, keyboard shortcuts

**Size**: ~10-50 KB (grows with project count)

**Backup**: Important to backup (contains all user customizations)

### Credentials

**Path**: `{DATA_DIR}/credentials.json`

**Schema**: See [Settings Schema - Credentials](settings-schema.md#credentials)

**Purpose**: API keys for Claude, OpenAI, Google, etc.

**Security**:
- File permissions: `0600` (read/write owner only)
- Never logged or exposed in UI
- Separate from settings for restricted access
- Should be encrypted at rest (future enhancement)

**Example**:
```json
{
  "version": 1,
  "apiKeys": {
    "anthropic": "sk-ant-api03-...",
    "google": "",
    "openai": ""
  }
}
```

### Session Metadata

**Path**: `{DATA_DIR}/sessions-metadata.json`

**Purpose**: Index of all chat sessions for quick loading

**Schema**:
```json
{
  "version": 1,
  "sessions": [
    {
      "id": "session-abc-123",
      "title": "Add authentication",
      "projectId": "project-1",
      "createdAt": "2026-01-25T10:00:00Z",
      "updatedAt": "2026-01-25T11:00:00Z",
      "archived": false
    }
  ]
}
```

**Usage**: Displayed in agent session list

### Agent Sessions

**Path**: `{DATA_DIR}/agent-sessions/{sessionId}.json`

**Purpose**: Full conversation history for agent chat

**Schema**: See [Session Schema](session-schema.md)

**Content**:
- All messages (user + assistant)
- Tool calls and results
- Thinking blocks (if extended thinking enabled)
- Timestamps

**Size**: Can grow large (MBs) for long conversations

## File Naming Conventions

### IDs

| Type | Format | Example |
|------|--------|---------|
| Feature ID | UUID v4 | `550e8400-e29b-41d4-a716-446655440000` |
| Session ID | `session-{timestamp}-{random}` | `session-1706169600-abc123` |
| Project ID | User-provided or `project-{timestamp}` | `my-app` or `project-1706169600` |

### File Extensions

| Type | Extensions | Encoding |
|------|-----------|----------|
| Metadata | `.json` | UTF-8 |
| Documentation | `.md` | UTF-8 |
| Images | `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp` | Binary |
| Text | `.txt` | UTF-8 |

## Persistence Strategy

### When Data is Written

| Event | Triggers | Files Updated |
|-------|----------|---------------|
| Feature created | User creates feature | `features/{id}/feature.json` |
| Feature updated | Drag to column, edit description | `features/{id}/feature.json` |
| Agent execution | Agent starts working | `features/{id}/agent-output.md` |
| Settings changed | User modifies settings | `settings.json` |
| Project opened | User switches project | Global `settings.json` (currentProjectId, projectHistory) |
| Chat message | User/agent sends message | `agent-sessions/{id}.json` |
| Session created | User starts chat | `sessions-metadata.json`, `agent-sessions/{id}.json` |

### Write Strategy

**Atomic Writes**:
1. Write to temporary file: `{filename}.tmp`
2. Verify write succeeded
3. Rename (atomic operation): `{filename}.tmp` → `{filename}`

**Error Handling**:
- File write failures logged to server console
- User notified via UI toast notification
- Retry logic for transient failures (disk full, permissions)

### Read Strategy

**Lazy Loading**:
- Settings: Loaded on server startup
- Features: Loaded when project opened
- Sessions: Loaded on demand (metadata index first, full content when opened)

**Caching**:
- Settings cached in memory, invalidated on write
- Features cached per project, invalidated on change
- Session metadata cached, full sessions loaded on demand

## Data Migration

### Version Changes

Settings files include `version` field:
- `settings.json` - `SETTINGS_VERSION = 6`
- `credentials.json` - `CREDENTIALS_VERSION = 1`
- `.automaker/settings.json` - `PROJECT_SETTINGS_VERSION = 1`

### Migration Process

On version mismatch:
1. Server detects old version
2. Runs migration function (e.g., `migrateSettingsV5toV6`)
3. Adds new fields with defaults
4. Preserves existing data
5. Updates version number
6. Writes migrated file

### Backward Compatibility

- Migrations are additive (never remove fields)
- Old clients can read new files (ignore unknown fields)
- New clients can read old files (apply migrations)

## Performance Characteristics

### Scalability Limits

| Resource | Limit | Impact |
|----------|-------|--------|
| Features per project | ~1,000 | Beyond this, UI may slow down |
| Chat messages per session | ~10,000 | Large sessions slow to load |
| Projects | ~100 | UI project list becomes unwieldy |
| Context files | ~50 files, ~5MB total | Larger context slows agent startup |

### Optimization Strategies

**For Large Projects**:
- Archive old features (move to `.automaker/archive/`)
- Split into multiple projects
- Clean up unused worktrees

**For Large Sessions**:
- Archive old sessions
- Split conversations into new sessions
- Periodic cleanup of old histories

## Backup Strategy

### What to Backup

**Critical** (user data loss):
- `{DATA_DIR}/settings.json` - All user preferences
- `{DATA_DIR}/credentials.json` - API keys
- `{projectPath}/.automaker/settings.json` - Project customizations

**Important** (work loss):
- `{projectPath}/.automaker/features/` - Feature metadata
- `{DATA_DIR}/agent-sessions/` - Chat histories

**Regenerable** (can be recreated):
- `{projectPath}/.automaker/analysis.json` - Cached analysis
- `{DATA_DIR}/sessions-metadata.json` - Rebuilt from sessions

### Backup Approaches

**Manual**:
```bash
# Backup global data
tar -czf automaker-backup-$(date +%Y%m%d).tar.gz ./data/

# Backup project data
tar -czf project-backup-$(date +%Y%m%d).tar.gz ./.automaker/
```

**Automated** (future enhancement):
- Settings → Backup → "Export All Data"
- Cloud sync integration (Dropbox, Google Drive)
- Scheduled backups

## Security Considerations

### Sensitive Data

| File | Sensitivity | Protection |
|------|-------------|------------|
| `credentials.json` | HIGH | File permissions `0600`, never logged |
| `feature.json` | MEDIUM | May contain proprietary requirements |
| `agent-sessions/*.json` | MEDIUM | May contain code snippets, design decisions |
| `settings.json` | LOW | Preferences only |

### Recommendations

1. **Never commit** `DATA_DIR` or `.automaker/` to git
2. **Encrypt at rest** (future): Use OS-level encryption (FileVault, BitLocker)
3. **Secure backups**: Encrypt backups if stored in cloud
4. **Least privilege**: Run server with minimal file permissions
5. **Path sandboxing**: `ALLOWED_ROOT_DIRECTORY` environment variable restricts file operations

## Related Documentation

- [Feature Schema](feature-schema.md) - Feature JSON structure
- [Settings Schema](settings-schema.md) - Settings and credentials structure
- [Session Schema](session-schema.md) - Agent session format
- [Platform Package](../../design/packages/platform.md) - Path management and security

## Sources

- CLAUDE.md (Data storage section)
- libs/platform/src/paths.ts (Path management)
- apps/server/src/services/settings-service.ts (Settings persistence)
- apps/server/src/services/feature-loader.ts (Feature loading)
