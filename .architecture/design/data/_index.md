# Data Design

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis -->
<!-- Status: generated -->

## Overview

Documentation of Automaker's file-based data storage architecture, schemas, and persistence patterns.

## Contents

| File | Description |
|------|-------------|
| [storage-architecture.md](storage-architecture.md) | Complete file system organization, storage hierarchy, backup strategy |
| [feature-schema.md](feature-schema.md) | Feature JSON schema, field reference, validation rules, lifecycle states |
| [settings-schema.md](settings-schema.md) | Global and project settings schemas, credentials, keyboard shortcuts, theme configuration |
| [session-schema.md](session-schema.md) | Agent session structure, message types, metadata format, session lifecycle |

## Key Concepts

### File-Based Storage

Automaker uses **no database** - all data is stored as JSON files in two locations:

1. **Per-Project Data** (`.automaker/`) - Features, context files, project settings
2. **Global Data** (`DATA_DIR`) - User preferences, API credentials, chat histories

### Storage Hierarchy

```
Project Storage (.automaker/)
├── features/{id}/feature.json      # Feature metadata
├── context/CLAUDE.md               # AI agent instructions
├── settings.json                   # Project-specific settings
├── spec.md                         # Project specification
└── worktrees/{id}/                 # Git worktrees for isolation

Global Storage (DATA_DIR)
├── settings.json                   # User preferences
├── credentials.json                # API keys (sensitive)
├── sessions-metadata.json          # Chat session index
└── agent-sessions/{id}.json        # Full conversation histories
```

### Schema Versioning

All JSON files include a `version` field for migration support:

```json
{
  "version": 6,
  ...
}
```

Migrations are additive (never remove fields), ensuring backward compatibility.

## Data Schemas

### Feature Schema

**Location**: `.automaker/features/{featureId}/feature.json`

**Key Fields**:
- `id` - UUID identifier
- `category` - Kanban column (backlog, in_progress, waiting_approval, verified)
- `description` - Feature requirements
- `model` - AI model to use (haiku, sonnet, opus)
- `planningMode` - Planning approach (skip, lite, spec, full)
- `dependencies` - Other features that must complete first
- `planSpec` - AI-generated plan (when spec/full mode)

**Related**: [feature-schema.md](feature-schema.md)

### Settings Schemas

**Global Settings**: `{DATA_DIR}/settings.json`

**Key Sections**:
- Theme and UI preferences
- Feature generation defaults (concurrency, planning mode, models)
- Phase model configuration (different models for different tasks)
- Keyboard shortcuts
- Project registry
- MCP server configuration

**Project Settings**: `{projectPath}/.automaker/settings.json`

**Key Overrides**:
- Project-specific theme
- Board background customization
- Worktree preferences
- Phase model overrides

**Credentials**: `{DATA_DIR}/credentials.json`

**Content**:
- Anthropic API key
- Google API key
- OpenAI API key

**Related**: [settings-schema.md](settings-schema.md)

### Session Schema

**Metadata**: `{DATA_DIR}/sessions-metadata.json`

**Purpose**: Fast index for session list (avoids loading full sessions)

**Full Session**: `{DATA_DIR}/agent-sessions/{sessionId}.json`

**Content**:
- All messages (user + assistant)
- Tool calls (read_file, write_file, execute_command)
- Thinking blocks (extended reasoning)
- Timestamps

**Related**: [session-schema.md](session-schema.md)

## Design Principles

### Atomicity

All file writes use atomic rename pattern:

1. Write to `{filename}.tmp`
2. Verify write succeeded
3. Atomic rename: `{filename}.tmp` → `{filename}`

Prevents corruption from crashes or power loss.

### Lazy Loading

- Settings loaded on startup
- Features loaded when project opened
- Sessions loaded on demand (metadata first, full content when opened)

Optimizes memory usage and startup time.

### Caching

- Settings cached in memory, invalidated on write
- Features cached per project
- Session metadata cached, full sessions loaded on demand

Reduces disk I/O for frequent reads.

### Separation of Concerns

**Project Data** (`.automaker/`):
- Lives with project repository
- Project-specific configuration
- Generated content (features, analysis)

**Global Data** (`DATA_DIR`):
- User-level preferences
- Cross-project data (sessions, credentials)
- System-wide configuration

Clear separation enables:
- Project portability
- Multi-user support (different DATA_DIR per user)
- Backup strategies (backup DATA_DIR for user data)

## Scalability

### Current Limits

| Resource | Recommended | Maximum |
|----------|-------------|---------|
| Features per project | ~500 | ~1,000 |
| Messages per session | ~5,000 | ~10,000 |
| Projects | ~50 | ~100 |
| Context files | ~20 files, ~2MB | ~50 files, ~5MB |

### Performance Optimization

**For Large Projects**:
- Archive old features
- Clean up unused worktrees
- Split into multiple projects

**For Large Sessions**:
- Archive completed sessions
- Start new sessions for new topics
- Paginate message display

## Security

### Sensitive Data

| File | Sensitivity | Protection |
|------|-------------|------------|
| `credentials.json` | HIGH | File permissions `0600`, never logged |
| `feature.json` | MEDIUM | May contain proprietary info |
| `agent-sessions/*.json` | MEDIUM | Code snippets, design decisions |

### Best Practices

1. Never commit `DATA_DIR` or `.automaker/` to git
2. Encrypt backups if stored in cloud
3. Use `ALLOWED_ROOT_DIRECTORY` to restrict file access
4. Run server with minimal file permissions

## Migration Strategy

### Version Changes

On schema version mismatch:

1. Server detects old version
2. Runs migration function
3. Adds new fields with defaults
4. Preserves existing data
5. Updates version number
6. Writes migrated file

### Backward Compatibility

- Old clients ignore unknown fields in new files
- New clients apply migrations to old files
- Migrations never remove fields

## Related Documentation

- [Architecture Overview](../architecture-overview.md) - System architecture patterns
- [Integration APIs](../../integration/) - API contracts for data access
- [Platform Package](../packages/platform.md) - Path management and security

## Sources

- libs/types/src/feature.ts
- libs/types/src/settings.ts
- libs/types/src/session.ts
- CLAUDE.md (Data storage documentation)
- apps/server/src/services/settings-service.ts
- apps/server/src/services/feature-loader.ts
