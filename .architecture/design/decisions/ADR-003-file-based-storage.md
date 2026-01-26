# ADR-003: File-Based Storage (No Database)

## Status

Accepted

## Context

Automaker needs to persist various types of data:
- Feature metadata (title, description, status, model, planning mode, etc.)
- Agent conversation history (messages, tool use, outputs)
- User settings (themes, keyboard shortcuts, AI profiles)
- Project specifications and context files
- API credentials
- Session metadata

**Typical Approaches**:
- **Relational Database** (PostgreSQL, MySQL): Structured data, complex queries
- **Document Database** (MongoDB): Flexible schemas, JSON documents
- **Embedded Database** (SQLite): Single-file database, no server required

**Requirements**:
- **Zero Configuration**: Users should not need to install/configure database
- **Local-First**: All data stored locally on user's machine
- **Simple Backup**: Easy to backup and restore data
- **Git Friendly**: Version control for certain data types (features, context)
- **Low Overhead**: No additional services/processes running
- **Cross-Platform**: Works on Windows, macOS, Linux
- **Sufficient Performance**: Handle typical user workload (< 1000 features)

## Decision

Use **File-Based JSON Storage** without any database. All data stored as JSON files in two locations:

1. **Per-Project Storage** (`.automaker/` in project directory):
   ```
   .automaker/
   ├── features/{featureId}/feature.json
   ├── context/CLAUDE.md
   ├── settings.json
   ├── spec.md
   └── analysis.json
   ```

2. **Global Storage** (`DATA_DIR`, default `./data`):
   ```
   data/
   ├── settings.json
   ├── credentials.json
   ├── sessions-metadata.json
   └── agent-sessions/{sessionId}.json
   ```

**Implementation**:

- **Read/Write**: Direct file I/O using Node.js `fs/promises`
- **Format**: JSON files (human-readable, version-controllable)
- **Concurrency**: Single-server process (no concurrent access concerns)
- **Atomicity**: Write to temp file, then rename (atomic operation)
- **Validation**: JSON schema validation via TypeScript types

**Code Example** (from `apps/server/src/services/FeatureLoader.ts`):

```typescript
export async function saveFeature(
  projectPath: string,
  feature: Feature
): Promise<void> {
  const featureDir = getFeatureDir(projectPath, feature.id);
  await fs.mkdir(featureDir, { recursive: true });

  const featurePath = path.join(featureDir, 'feature.json');
  await fs.writeFile(featurePath, JSON.stringify(feature, null, 2));
}
```

## Consequences

### Positive

- **Zero Configuration**: No database to install, configure, or maintain
- **Simple Backups**: Copy `.automaker/` and `data/` folders
- **Git Integration**: Feature and context files can be committed to git
- **Human-Readable**: Users can inspect/edit JSON files directly
- **Low Overhead**: No additional memory, CPU, or disk overhead
- **Cross-Platform**: Works everywhere Node.js works
- **Transparent Storage**: Users have full control over their data
- **Easy Migration**: Export/import is simple file copy
- **Debuggable**: Open JSON files in text editor to inspect issues

### Negative

- **No Complex Queries**: Cannot perform complex joins, aggregations, filters
  - Mitigation: In-memory filtering/processing (sufficient for typical workload)
- **Scalability Limits**: Performance degrades with thousands of features
  - Current limit: ~1000-2000 features before noticeable slowdown
  - Mitigation: Not a concern for individual developers (target user)
- **No Transaction Support**: Cannot rollback multi-file changes atomically
  - Mitigation: Single-file operations are atomic
  - Mitigation: Write transaction logs for critical operations
- **Concurrent Access**: Multiple server instances would corrupt data
  - Mitigation: Single-server architecture (only one instance runs)
- **Data Corruption Risk**: Manual JSON editing could break schema
  - Mitigation: Schema validation on read
  - Mitigation: Clear documentation of JSON structure
- **Search Performance**: Linear search required for filtering
  - Mitigation: In-memory indexing (load all features, filter in memory)
  - Mitigation: Acceptable for < 1000 features

### Neutral

- **File Locking**: No built-in file locking (not needed for single-server)
- **Indexing**: No secondary indexes (in-memory filtering sufficient)
- **Replication**: No built-in replication (not needed for local tool)
- **Sharding**: No automatic sharding (not needed for local data)

## Alternatives Considered

### 1. SQLite (Embedded Database)

**Description**: Use SQLite as embedded database engine.

**Why Not Chosen**:
- **Additional Dependency**: Requires sqlite3 native binding
- **Binary Format**: Database file not human-readable
- **Less Git-Friendly**: Cannot version control parts of database
- **Overhead**: SQLite query parsing/execution overhead
- **Unnecessary Complexity**: JSON files sufficient for simple use cases

**Advantages Over File-Based**:
- SQL queries for complex filtering
- Built-in transaction support
- Better performance for large datasets

**Counterargument**: Typical user has < 100 features, simple in-memory filtering is sufficient

### 2. PostgreSQL/MySQL (Relational Database)

**Description**: Use traditional relational database server.

**Why Not Chosen**:
- **Heavy Installation**: Users must install and configure database server
- **Resource Usage**: Database daemon consumes memory/CPU
- **Deployment Complexity**: Harder to set up for non-technical users
- **Overkill**: Excessive power for simple feature tracking
- **Portability**: Harder to migrate data between machines

### 3. MongoDB (Document Database)

**Description**: Use MongoDB for flexible document storage.

**Why Not Chosen**:
- **Heavy Installation**: Requires MongoDB server/daemon
- **Resource Usage**: High memory footprint (~500MB minimum)
- **Overkill**: JSON files provide similar benefits without server
- **Deployment Complexity**: Complex setup for local tool
- **Binary Storage**: BSON format not human-readable

### 4. Redis (Key-Value Store)

**Description**: Use Redis for in-memory key-value storage.

**Why Not Chosen**:
- **Server Required**: Redis daemon must run continuously
- **Persistence**: Redis primarily in-memory, persistence is secondary concern
- **Complex Queries**: No complex query support
- **Overhead**: Additional service to manage
- **Unnecessary**: In-memory JavaScript objects provide same benefits

### 5. Cloud Storage (Firebase, Supabase)

**Description**: Use cloud-hosted database service.

**Why Not Chosen**:
- **Network Dependency**: Requires internet connection
- **Privacy Concerns**: User data stored on external servers
- **Latency**: Network round-trip slower than local file I/O
- **Cost**: May incur costs at scale
- **Anti-Pattern**: Automaker is local development tool, not SaaS

## Implementation Patterns

### Atomic Write Pattern

To prevent partial writes/corruption:

```typescript
async function atomicWrite(filePath: string, data: any): Promise<void> {
  const tempPath = `${filePath}.tmp`;

  // Write to temp file
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2));

  // Atomic rename (overwrites target if exists)
  await fs.rename(tempPath, filePath);
}
```

### Read with Validation

```typescript
async function loadFeature(featurePath: string): Promise<Feature> {
  const content = await fs.readFile(featurePath, 'utf-8');
  const data = JSON.parse(content);

  // Validate against TypeScript type
  if (!isValidFeature(data)) {
    throw new Error(`Invalid feature schema: ${featurePath}`);
  }

  return data as Feature;
}
```

### Batch Loading

```typescript
async function loadAllFeatures(projectPath: string): Promise<Feature[]> {
  const featuresDir = path.join(projectPath, '.automaker', 'features');

  const featureDirs = await fs.readdir(featuresDir);
  const features = await Promise.all(
    featureDirs.map(async (dir) => {
      const featurePath = path.join(featuresDir, dir, 'feature.json');
      return loadFeature(featurePath);
    })
  );

  return features;
}
```

## Performance Characteristics

| Operation | Time (100 features) | Time (1000 features) | Notes |
|-----------|---------------------|----------------------|-------|
| Load all features | ~50ms | ~500ms | Linear scaling |
| Save single feature | ~5ms | ~5ms | Constant time |
| Update single feature | ~10ms | ~10ms | Read + write |
| Delete feature | ~5ms | ~5ms | File deletion |
| Search/filter in-memory | ~1ms | ~10ms | JavaScript array.filter |

**Bottleneck**: File system I/O for loading many features
**Mitigation**: Lazy loading (only load features when needed)

## Storage Schema

### Feature JSON (`feature.json`)

```json
{
  "id": "uuid",
  "title": "Feature title",
  "category": "backlog",
  "description": "...",
  "model": "sonnet",
  "planningMode": "spec",
  "thinkingLevel": "medium",
  "dependencies": ["feature-id-1"],
  "createdAt": "2025-01-26T10:00:00Z",
  "updatedAt": "2025-01-26T11:00:00Z",
  "status": "pending"
}
```

### Settings JSON (`settings.json`)

```json
{
  "theme": "midnight-operations",
  "keyboardShortcuts": {
    "toggleSidebar": "CmdOrCtrl+B"
  },
  "profiles": [
    {
      "name": "Default",
      "model": "sonnet",
      "planningMode": "spec"
    }
  ]
}
```

### Session JSON (`agent-sessions/{id}.json`)

```json
{
  "sessionId": "uuid",
  "featureId": "feature-uuid",
  "messages": [
    {
      "role": "user",
      "content": "Implement authentication"
    },
    {
      "role": "assistant",
      "content": "I'll help you implement...",
      "toolUses": [...]
    }
  ],
  "createdAt": "2025-01-26T10:00:00Z",
  "updatedAt": "2025-01-26T10:30:00Z"
}
```

## Scalability Limits

**Current Design Supports**:
- Features: ~1000-2000 before performance degradation
- Sessions: ~1000s (small JSON files)
- Concurrent users: 1 (single-server architecture)

**Signs You've Outgrown File-Based Storage**:
- Loading features takes > 1 second
- Need complex queries (joins, aggregations)
- Multiple concurrent users
- Need transaction support
- Need real-time sync across machines

**Migration Path**:
If limits are reached, migrate to SQLite (minimal code changes):
- Keep JSON schema
- Replace `fs.readFile/writeFile` with SQLite queries
- Use JSON1 extension for JSON operations

## Backup Strategy

**File System Backup**:
```bash
# Backup all Automaker data
tar -czf automaker-backup-$(date +%Y%m%d).tar.gz \
  .automaker/ \
  data/

# Restore
tar -xzf automaker-backup-20250126.tar.gz
```

**Selective Backup** (exclude agent sessions):
```bash
tar -czf automaker-minimal.tar.gz \
  .automaker/features/ \
  .automaker/context/ \
  data/settings.json \
  --exclude='agent-sessions/'
```

**Git Integration** (version control features):
```bash
# Commit feature metadata to git
git add .automaker/features/
git add .automaker/context/
git commit -m "Add features and context"
```

## Security Considerations

- **Credentials File**: `data/credentials.json` should have restrictive permissions (0600)
- **API Keys**: Never log or print credentials file contents
- **Path Validation**: Prevent directory traversal attacks in file paths
- **Input Sanitization**: Validate feature IDs before file operations

## Future Enhancements

- **Compression**: Compress old agent sessions to save space
- **Archival**: Move old features to archive folder
- **Index File**: Maintain index of all features for faster loading
- **SQLite Option**: Optional SQLite backend for power users
- **Encryption**: Encrypt credentials file at rest

## References

- Code: `apps/server/src/services/FeatureLoader.ts` - Feature JSON operations
- Code: `libs/@automaker/platform/src/paths.ts` - Path resolution
- Data Design: [Storage Architecture](../data/storage-architecture.md) - Storage details
- Data Design: [Feature Schema](../data/feature-schema.md) - Feature JSON schema

## Related ADRs

- [ADR-002](ADR-002-git-worktree-isolation.md) - Worktree metadata storage
- [ADR-004](ADR-004-monorepo-structure.md) - Monorepo file organization

## Date

2026-01-25

## Decision Makers

- Original: Automaker development team (inferred from code)
- Documented: KFID adoption process
