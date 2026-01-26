# Planning Modes Guide

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis + domain-model -->
<!-- Status: generated -->

## Overview

Planning modes control how AI agents approach feature implementation. Automaker offers four planning modes with different levels of upfront analysis and plan generation.

## The Four Planning Modes

```
Skip ──► Lite ──► Spec ──► Full
 │        │        │        │
 ▼        ▼        ▼        ▼
Fast    Guided   Planned  Comprehensive
```

### Mode Comparison

| Mode | Upfront Planning | Execution | Best For |
|------|-----------------|-----------|----------|
| **Skip** | None | Immediate implementation | Simple, well-defined tasks |
| **Lite** | Basic outline | Guided implementation | Moderate complexity |
| **Spec** | Detailed plan | Planned implementation | Complex features |
| **Full** | Multi-agent plan | Parallel execution | Large, multi-part features |

## Skip Mode

**Philosophy**: "Just do it"

### How It Works

1. Feature moves to In Progress
2. Agent reads description
3. Agent immediately starts coding
4. No plan generation
5. Single-pass implementation

### When to Use

✅ **Good For**:
- Simple bug fixes
- Small feature additions
- Well-documented requirements
- Straightforward changes
- Quick iterations

❌ **Avoid For**:
- Complex architecture changes
- Multi-file refactors
- Unclear requirements
- Features with dependencies
- Critical system components

### Example

**Feature Description**:
```markdown
Add a "Delete Account" button to the user settings page.
The button should show a confirmation dialog before deletion.
```

**Why Skip Mode**:
- Clear, single-component change
- Well-defined behavior
- Low complexity
- Fast turnaround needed

### Configuration

```typescript
{
  planningMode: 'skip',
  requirePlanApproval: false  // Not applicable
}
```

## Lite Mode

**Philosophy**: "Outline before coding"

### How It Works

1. Feature moves to In Progress
2. Agent analyzes requirements
3. Agent creates brief outline (not shown to user)
4. Agent uses outline to guide implementation
5. Single-agent execution

### When to Use

✅ **Good For**:
- Moderate complexity features
- Features spanning 2-5 files
- Some architectural decisions
- Standard CRUD operations
- Features with clear scope but multiple steps

❌ **Avoid For**:
- Trivial one-liners (use Skip)
- Highly complex features (use Spec)
- Features needing user approval of approach

### Example

**Feature Description**:
```markdown
Add pagination to the user list API endpoint.

Requirements:
- Support page and limit query parameters
- Return total count in response
- Default to 20 items per page
- Update frontend to use pagination
```

**Why Lite Mode**:
- Multiple steps (backend + frontend)
- Some design decisions (pagination strategy)
- Not critical enough for full spec
- Agent can handle with brief outline

### Configuration

```typescript
{
  planningMode: 'lite',
  requirePlanApproval: false  // Outline not shown
}
```

## Spec Mode

**Philosophy**: "Plan, approve, execute"

### How It Works

1. Feature moves to In Progress
2. Agent analyzes requirements deeply
3. **Agent generates detailed plan**
4. **User reviews and approves/rejects plan**
5. On approval, agent executes according to plan
6. Single-agent execution (but planned)

### When to Use

✅ **Good For**:
- Complex features (5+ files)
- Architectural changes
- Critical system components
- Features with multiple approaches
- When you want to review approach first
- Learning/understanding complex changes

❌ **Avoid For**:
- Simple changes (unnecessary overhead)
- Extremely urgent fixes
- Exploratory/spike work

### Example

**Feature Description**:
```markdown
Implement real-time collaborative editing for documents.

Requirements:
- Multiple users can edit same document
- Changes sync in real-time
- Conflict resolution for simultaneous edits
- User presence indicators
- Change history tracking
```

**Why Spec Mode**:
- Architectural complexity (WebSocket, CRDT, etc.)
- Multiple valid approaches
- Critical feature (conflicts could lose data)
- User should approve approach before coding

### Plan Generation

**Plan Includes**:
- Task breakdown
- Implementation approach
- Architecture decisions
- Files to create/modify
- Test strategy
- Estimated complexity

**Plan Example**:
```markdown
## Implementation Plan

### Approach
Use Operational Transformation (OT) for conflict resolution with WebSocket transport.

### Tasks
1. Add socket.io dependency
2. Create document sync service
3. Implement OT algorithm
4. Add client-side sync manager
5. Create presence tracking
6. Add change history storage

### Architecture Decisions
- **Sync Protocol**: WebSocket (bidirectional, low latency)
- **Conflict Resolution**: OT (proven, well-supported)
- **Storage**: Append-only change log (audit trail)

### Files
- backend/services/document-sync.ts (new)
- frontend/hooks/use-document-sync.ts (new)
- shared/types/ot-operations.ts (new)

### Tests
- Unit: OT algorithm correctness
- Integration: Multi-client sync scenarios
- E2E: Simultaneous editing workflows
```

### Approval Workflow

**User Reviews Plan**:
1. Click "View Plan" on feature card
2. Read approach and tasks
3. Verify matches expectations
4. Check for missing requirements

**Options**:
- ✅ **Approve**: "This looks good, proceed"
- ❌ **Reject**: "Wrong approach, back to Backlog"
- 💬 **Request Changes**: "Use library X instead, regenerate"

### Configuration

```typescript
{
  planningMode: 'spec',
  requirePlanApproval: true,  // Recommended
  thinkingLevel: 'medium'     // Deep analysis for planning
}
```

## Full Mode

**Philosophy**: "Multi-agent task delegation"

### How It Works

1. Feature moves to In Progress
2. Agent generates detailed plan with **multiple tasks**
3. User approves plan
4. **System spawns multiple agents** (one per task)
5. Agents execute tasks **in parallel**
6. Coordination via file locks
7. All complete → Feature to Waiting Approval

### When to Use

✅ **Good For**:
- Large features (10+ files)
- Features with independent parts
- Refactors spanning entire codebase
- Multi-component features
- When speed matters (parallel execution)

❌ **Avoid For**:
- Simple features (overhead not worth it)
- Features with tight coupling
- When order of changes matters

### Example

**Feature Description**:
```markdown
Add comprehensive analytics dashboard.

Components:
- Backend analytics API (data collection)
- Database schema for metrics
- Real-time WebSocket updates
- Frontend dashboard UI (charts, tables)
- Export to CSV/PDF
- Admin configuration panel
```

**Why Full Mode**:
- Multiple independent components
- Can be built in parallel
- Large scope (many files)
- Different skill areas (backend, frontend, database)

### Multi-Agent Execution

**Plan with N Tasks**:
```markdown
## Task 1: Analytics API
Agent 1: Create backend endpoints for data collection

## Task 2: Database Schema
Agent 2: Add metrics tables and migrations

## Task 3: WebSocket Updates
Agent 3: Implement real-time metric streaming

## Task 4: Frontend Dashboard
Agent 4: Build React dashboard components

## Task 5: Export Features
Agent 5: Add CSV/PDF export functionality

## Task 6: Admin Panel
Agent 6: Create configuration UI
```

**Parallel Execution**:
```
Time →
  │
  ├─ Agent 1 (API)       ████████░░
  ├─ Agent 2 (DB)        ███░░░░░░░
  ├─ Agent 3 (WS)        ░░███████░
  ├─ Agent 4 (UI)        ░░░░██████
  ├─ Agent 5 (Export)    ░░░░░░████
  └─ Agent 6 (Admin)     ░░░░░░░███
```

### Coordination

**File Locks**:
- Agents coordinate via file lock system
- Prevents simultaneous edits to same file
- Ensures merge conflicts avoided

**Progress Tracking**:
```
Plan Progress: 4/6 tasks complete
- ✅ Task 1: Analytics API
- ✅ Task 2: Database Schema
- ✅ Task 3: WebSocket Updates
- ✅ Task 4: Frontend Dashboard
- ⏳ Task 5: Export Features (in progress)
- ⏳ Task 6: Admin Panel (in progress)
```

### Configuration

```typescript
{
  planningMode: 'full',
  requirePlanApproval: true,
  thinkingLevel: 'high',       // Deep planning needed
  maxConcurrency: 3            // Max parallel agents
}
```

## Choosing the Right Mode

### Decision Tree

```
Is the feature < 3 files and well-defined?
  │
  ├─ YES → Use SKIP MODE
  │
  └─ NO
      │
      Is the feature critical or architecturally complex?
        │
        ├─ YES
        │   │
        │   Can it be split into independent tasks?
        │     │
        │     ├─ YES → Use FULL MODE
        │     │
        │     └─ NO → Use SPEC MODE
        │
        └─ NO → Use LITE MODE
```

### Quick Reference

| Feature Characteristics | Recommended Mode |
|------------------------|------------------|
| 1-2 files, simple logic | Skip |
| 3-5 files, standard patterns | Lite |
| 5-10 files, complex logic | Spec |
| 10+ files, parallelizable | Full |
| Critical system component | Spec or Full |
| Quick bug fix | Skip |
| Unclear requirements | Spec (plan helps clarify) |
| Learning/training | Spec (review approach) |

## Plan Approval Best Practices

### What to Review in Plans

**Architecture Decisions**:
- ✅ "Why this approach?"
- ✅ "Are there better alternatives?"
- ✅ "Matches our patterns?"

**Completeness**:
- ✅ "All requirements covered?"
- ✅ "Edge cases considered?"
- ✅ "Tests included?"

**Scope**:
- ✅ "Changes are focused?"
- ✅ "No unnecessary refactors?"
- ✅ "Breaking changes identified?"

### When to Reject Plans

❌ **Wrong Architecture**:
- Uses outdated patterns
- Doesn't match existing codebase style
- Over-engineered for requirements

❌ **Missing Requirements**:
- Forgot key acceptance criteria
- Skipped error handling
- No test strategy

❌ **Out of Scope**:
- Includes unrelated changes
- Massive refactors not requested
- Changes files unnecessarily

### Providing Feedback

**Good Feedback**:
```
Use our existing AuthService instead of creating a new one.
Reference: src/services/auth-service.ts
```

**Vague Feedback** (avoid):
```
This doesn't look right.
```

**Better**:
```
The authentication approach should use JWT tokens with
refresh tokens, not session cookies. See our API design
standards in .automaker/context/api-standards.md
```

## Performance Considerations

### Mode Impact on Speed

| Mode | Planning Time | Execution Time | Total Time |
|------|---------------|----------------|------------|
| Skip | 0 seconds | Fast | Fastest |
| Lite | 10-30 seconds | Fast | Fast |
| Spec | 1-3 minutes | Moderate | Moderate |
| Full | 2-5 minutes | Parallel (fast) | Variable |

### When Speed Matters

**Critical Bugs**: Use Skip or Lite
- Get fix deployed ASAP
- Review can happen after

**Feature Development**: Use Spec or Full
- Quality over speed
- Prevents rework from wrong approach

## Common Patterns

### Gradual Escalation

Start with simpler mode, escalate if needed:

1. Try **Skip** for simple feature
2. Feature fails or partial → Retry with **Lite**
3. Still issues → Move to **Spec** for proper planning
4. Very large → Consider **Full** with task breakdown

### Mode Per Feature Type

**Bug Fixes**: Skip or Lite
**New Features**: Spec or Full
**Refactors**: Spec (review approach first)
**Tests**: Lite or Skip
**Documentation**: Skip

### Project Defaults

Set default in Settings → Defaults:

```typescript
{
  defaultPlanningMode: 'spec',      // Project default
  defaultRequirePlanApproval: true  // Always review plans
}
```

Per-feature override in feature creation dialog.

## Related Documentation

- [Feature Lifecycle](../../ux/user-flows/feature-lifecycle.md) - Complete workflow
- [Best Practices](best-practices.md) - Feature description tips
- [Auto Mode](auto-mode.md) - Automated execution with planning
- [Configuration](configuration.md) - Setting defaults

## Sources

- libs/types/src/settings.ts (PlanningMode type)
- business/domain-model.md (Planning mode descriptions)
- apps/server/src/services/agent-service.ts (Plan generation logic)
