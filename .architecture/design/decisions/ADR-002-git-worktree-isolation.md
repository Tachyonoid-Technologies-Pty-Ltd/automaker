# ADR-002: Git Worktree Isolation for Feature Safety

## Status

Accepted

## Context

Automaker executes AI agents that autonomously write, modify, and delete code in user repositories. Allowing AI agents to directly modify protected branches (`master`, `development`) poses significant risks:

**Risks of Direct Protected Branch Modification**:

- AI agent could break the codebase, leaving repository in broken state
- No rollback mechanism if AI generates incorrect code
- Concurrent development would conflict with AI changes
- No safe way to review changes before integrating to protected branches
- Difficult to isolate what changed during agent execution

**Requirements**:

- **Safety**: AI agents must not modify protected branches directly
- **Isolation**: Each feature executes in isolated environment
- **Reviewability**: Changes must be reviewable before integration
- **Rollback**: Easy to discard agent changes if unsatisfactory
- **Parallelism**: Support multiple features in parallel (future requirement)
- **Git Native**: Use standard Git features (no custom merge logic)

## Decision

Use **Git Worktrees** to create isolated working directories for each feature execution.

**Implementation**:

1. **Worktree Creation** (from `@automaker/git-utils`):

   ```bash
   git worktree add .automaker/worktrees/{featureId} -b feature-{featureId}
   ```

   - Creates separate working directory at `.automaker/worktrees/{featureId}/`
   - Creates feature-specific branch: `feature-{featureId}`
   - Worktree shares git object database with main repository (efficient)

2. **Agent Execution in Worktree**:
   - All AI agent operations (file reads, writes, commands) occur in worktree path
   - Agent sees isolated view of codebase
   - Changes affect only the feature branch, not the base branch

3. **Review and Integration**:
   - User reviews agent-generated changes in worktree
   - Diff generated: `git diff master...{featureBranch}`
   - If approved: Merge feature branch to `development` (via PR)
   - If rejected: Delete worktree and branch, discard all changes

4. **Cleanup**:
   ```bash
   git worktree remove .automaker/worktrees/{featureId}
   git branch -D feature-{featureId}
   ```

**Code Location**: `libs/git-utils/src/worktree.ts`

## Consequences

### Positive

- **Safety**: Protected branches (`master`, `development`) never modified by AI agent directly
- **Easy Rollback**: Deleting worktree discards all agent changes
- **Review Process**: Clean diff shows exactly what changed
- **Git Native**: Uses standard Git worktree feature (well-documented, reliable)
- **Efficient Storage**: Worktrees share git objects (minimal disk overhead)
- **Parallelism Ready**: Can execute multiple features in parallel worktrees (future)
- **Branch History**: Full git history of each feature in separate branch
- **No Merge Conflicts on Protected Branches**: Conflicts isolated to worktree

### Negative

- **Disk Space**: Each worktree contains full working tree copy (~100MB typical)
  - Mitigation: Worktrees stored in `.automaker/worktrees/` (can be gitignored)
  - Mitigation: Cleanup worktrees after feature completion
- **Worktree Management**: Must create/delete worktrees for each feature
  - Mitigation: `@automaker/git-utils` handles all worktree operations
- **Branch Proliferation**: Each feature creates new branch
  - Mitigation: Branches deleted after worktree removal
- **Learning Curve**: Some users unfamiliar with git worktrees
  - Mitigation: Abstracted behind service layer, users unaware of worktree details

### Neutral

- **Git Repository Required**: Automaker only works with git repositories
  - Acceptable: Git is de facto standard, most projects use git
- **Worktree Metadata**: Must track which worktree belongs to which feature
  - Solution: Metadata stored in `.automaker/worktrees/{id}/meta.json`
- **Merge Complexity**: Users must manually merge feature branches to `development`
  - Future: Could add automatic merge functionality

## Alternatives Considered

### 1. Direct Protected Branch Modification

**Description**: AI agents modify files directly in protected branches, rely on git for rollback.

**Why Not Chosen**:

- **Unsafe**: Agent could break build, leave repository in unusable state
- **No Isolation**: Concurrent development conflicts with AI changes
- **Poor Review Experience**: Changes mixed with other commits, hard to isolate
- **Revert Complex**: Git revert requires careful conflict resolution

### 2. Temporary Clone/Snapshot

**Description**: Clone entire repository to temporary directory for feature execution.

**Why Not Chosen**:

- **High Disk Overhead**: Full clone duplicates git database (~500MB-2GB)
- **Slow Setup**: Clone operation takes time (especially for large repos)
- **No Shared History**: Clone is separate repository, not linked to original
- **Complex Merge**: Merging changes back requires remote push/pull

### 3. Git Stash/Restore

**Description**: Stash current changes, let agent modify, review, then restore or apply.

**Why Not Chosen**:

- **Single Feature Only**: Can't have multiple features in parallel
- **Complex Workflow**: Stash management is error-prone
- **No Branch History**: Changes not in separate branch, hard to track
- **Conflict Risk**: Stash apply can create conflicts

### 4. Virtual File System Overlay

**Description**: Use FUSE or similar to create overlay filesystem.

**Why Not Chosen**:

- **High Complexity**: Requires OS-specific filesystem drivers
- **Reliability**: FUSE overlays can be unstable
- **Platform Limitations**: Difficult on Windows, macOS
- **Maintenance Burden**: More infrastructure to maintain

### 5. Docker Container Isolation

**Description**: Execute agent in Docker container with mounted repository.

**Why Not Chosen**:

- **Heavyweight**: Requires Docker daemon, images
- **Slower**: Container startup overhead
- **Complex Setup**: Users must install Docker
- **Overkill**: Worktree isolation is sufficient

## Implementation Details

**Worktree Creation** (`libs/git-utils/src/worktree.ts`):

```typescript
export async function createWorktree(
  repoPath: string,
  featureId: string,
  branchName: string
): Promise<string> {
  const worktreePath = path.join(repoPath, '.automaker', 'worktrees', featureId);

  // Create git worktree
  await spawnProcess('git', ['worktree', 'add', worktreePath, '-b', branchName], { cwd: repoPath });

  return worktreePath;
}
```

**Metadata Tracking** (`.automaker/worktrees/{featureId}/meta.json`):

```json
{
  "featureId": "uuid-123",
  "branchName": "feature-uuid-123",
  "createdAt": "2025-01-26T10:00:00Z",
  "baseBranch": "master"
}
```

**Diff Generation** (from `libs/git-utils/src/diff.ts`):

```typescript
export async function getGitRepositoryDiffs(worktreePath: string): Promise<string[]> {
  // Get diffs between feature branch and base branch
  const result = await spawnProcess(
    'git',
    [
      'diff',
      'master...HEAD', // Compare to master branch
    ],
    { cwd: worktreePath }
  );

  return result.stdout;
}
```

## Usage Pattern

```
User creates feature
    ↓
Server creates worktree at .automaker/worktrees/{featureId}
    ↓
Server creates branch feature-{featureId}
    ↓
Agent executes in worktree path
    ↓
Agent modifies files (reads, writes, commands)
    ↓
Server generates diff: git diff master...feature-{featureId}
    ↓
User reviews changes in UI
    ↓
User approves → Merge branch to development (via PR) → Delete worktree
User rejects → Delete worktree and branch (discard all changes)
```

## Security Considerations

- **Path Traversal Prevention**: Worktree paths validated before git operations
- **Permission Checks**: Worktree creation fails if user lacks write permissions
- **Disk Space**: Pre-flight check for available disk space before worktree creation
- **Cleanup on Failure**: Worktrees cleaned up even if agent crashes

## Performance Impact

| Operation            | Time         | Notes                          |
| -------------------- | ------------ | ------------------------------ |
| Create worktree      | 2-5 seconds  | Depends on repository size     |
| Delete worktree      | < 1 second   | Instant file deletion          |
| Git diff in worktree | 1-3 seconds  | Depends on number of changes   |
| Merge to development | 5-10 seconds | Depends on conflict resolution |

## Future Enhancements

- **Automatic Merge**: Option to auto-merge feature branch to `development` if no conflicts
- **Worktree Pooling**: Reuse worktrees for related features
- **Parallel Execution**: Execute multiple features in parallel worktrees
- **Worktree Snapshots**: Save worktree state at checkpoints

## References

- Code: `libs/git-utils/src/worktree.ts` - Worktree creation/deletion
- Code: `apps/server/src/routes/worktree/` - Worktree API endpoints
- Code: `apps/server/src/services/AgentService.ts` - Worktree usage in agent execution
- Git Docs: https://git-scm.com/docs/git-worktree
- Integration: [Worktree API](../../integration/api-contracts/worktree-api.md) - API documentation

## Related ADRs

- [ADR-003](ADR-003-file-based-storage.md) - Worktree metadata storage
- [ADR-006](ADR-006-claude-agent-sdk.md) - Agent execution in worktree

## Date

2026-01-25

## Decision Makers

- Original: Automaker development team (inferred from code)
- Documented: KFID adoption process
