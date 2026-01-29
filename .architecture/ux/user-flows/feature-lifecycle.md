# Feature Lifecycle User Flow

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: domain-model + UX analysis -->
<!-- Status: generated -->

## Overview

The complete journey of a feature from conception to verification, including all user interactions and system state transitions.

## Flow Diagram

```
┌──────────────┐
│ Create       │
│ Feature      │
└──────┬───────┘
       │
       ▼
┌──────────────────────────────────────┐
│ BACKLOG COLUMN                       │
│                                      │
│ Status: Not Started                  │
│ User Actions:                        │
│ - Edit description                   │
│ - Add images                         │
│ - Set dependencies                   │
│ - Configure AI model                 │
│ - Set planning mode                  │
│ - Drag to In Progress                │
└──────┬───────────────────────────────┘
       │
       │ User drags to In Progress
       ▼
┌──────────────────────────────────────┐
│ IN PROGRESS COLUMN                   │
│                                      │
│ System Actions:                      │
│ 1. Check dependencies (all verified?)│
│ 2. Create git worktree               │
│ 3. Start AI agent                    │
│ 4. Generate plan (if spec/full mode) │
│ 5. Request approval (if required)    │
│ 6. Execute implementation            │
│                                      │
│ User Actions:                        │
│ - Approve/reject plan                │
│ - Send follow-up instructions        │
│ - Stop execution                     │
│ - View real-time progress            │
│ - Monitor in Terminal                │
└──────┬───────────────────────────────┘
       │
       │ Agent completes (success/failure)
       ▼
┌──────────────────────────────────────┐
│ WAITING APPROVAL COLUMN              │
│                                      │
│ Status: Completed, Awaiting Review   │
│                                      │
│ User Actions:                        │
│ - View agent output log              │
│ - View git diff                      │
│ - Review code changes                │
│ - Run tests manually                 │
│ - Request changes (→ In Progress)    │
│ - Approve (→ Verified)               │
│ - Reject (→ Backlog)                 │
└──────┬───────────────────────────────┘
       │
       │ User approves
       ▼
┌──────────────────────────────────────┐
│ VERIFIED COLUMN                      │
│                                      │
│ Status: Approved, Ready to Merge     │
│                                      │
│ User Actions:                        │
│ - Merge worktree to development             │
│ - Create pull request                │
│ - Delete worktree                    │
│ - Archive feature                    │
└──────────────────────────────────────┘
```

## Step-by-Step Flow

### Step 1: Create Feature

**User Actions**:

1. Navigate to Board view (`K`)
2. Click "New Feature" or press `Ctrl+N`
3. Fill in feature details:
   - Title (or auto-generate from description)
   - Description (markdown supported)
   - Select AI model (Opus, Sonnet, Haiku)
   - Choose planning mode (skip, lite, spec, full)
   - Set thinking level (none, medium, deep, ultra)
   - Add dependencies (optional)
   - Attach images (drag-drop or file picker)
   - Attach text files (reference docs, examples)
4. Click "Create Feature"

**System Actions**:

- Generate unique feature ID (UUID)
- Create `.automaker/features/{id}/` directory
- Save `feature.json`
- Create `images/` subdirectory if images attached
- Add feature card to Backlog column
- Emit `feature:created` event

**Result**: Feature card appears in Backlog

---

### Step 2: Configure and Prepare

**User Actions** (while in Backlog):

- Edit description if needed
- Add/remove images
- Set or update dependencies
- Change AI model if desired
- Adjust planning mode
- Enable/disable plan approval requirement

**System Actions**:

- Update `feature.json` on each change
- Emit `feature:updated` event
- Validate dependencies (no circular deps)

---

### Step 3: Start Execution

**User Actions**:

1. Drag feature card to "In Progress" column
   - Alternative: Right-click → "Move to In Progress"
   - Alternative: Select feature, press keyboard shortcut

**System Actions**:

1. **Dependency Check**:
   - Verify all dependencies are in "Verified" state
   - If blocked: Show warning, prevent move
   - If clear: Proceed

2. **Concurrency Check**:
   - Check current running features count
   - If at max (default: 3): Add to queue
   - If available: Proceed immediately

3. **Git Worktree Creation**:

   ```bash
   git worktree add .automaker/worktrees/{featureId} -b feature/{featureId}
   ```

   - Emit `worktree:created` event

4. **Context Loading**:
   - Scan `.automaker/context/` directory
   - Load all markdown, text, and image files
   - Prepare context for agent prompt

5. **Agent Initialization**:
   - Emit `agent:start` event
   - Initialize Claude Agent SDK session
   - Set working directory to worktree path

6. **Planning (if spec or full mode)**:
   - Agent analyzes requirements
   - Generates implementation plan
   - Emit `plan:generated` event
   - Wait for approval if `requirePlanApproval: true`

**User Monitoring**:

- View real-time progress in feature card
- See tool use indicators (file reads, commands)
- Watch terminal if needed
- Send follow-up instructions via agent chat

---

### Step 4: Plan Approval (Optional)

**Triggered When**: Planning mode is `spec` or `full` AND `requirePlanApproval: true`

**User Actions**:

1. Plan notification appears
2. Click "View Plan" on feature card
3. Review plan content:
   - Tasks breakdown
   - Approach description
   - Estimated complexity
   - File changes planned
4. Decision:
   - **Approve**: Click "Approve Plan"
   - **Reject**: Click "Reject Plan", optionally provide feedback
   - **Modify**: Send additional instructions, request regeneration

**System Actions on Approval**:

- Update `feature.planSpec.status = 'approved'`
- Emit `plan:approved` event
- Resume agent execution

**System Actions on Rejection**:

- Update `feature.planSpec.status = 'rejected'`
- Emit `plan:rejected` event
- Stop execution
- Move feature back to Backlog (optional)

---

### Step 5: Implementation

**Automatic (Agent Actions)**:

1. Read relevant files
2. Analyze existing code
3. Write new code / modify existing
4. Run tests (if not skipped)
5. Generate summary
6. Save output to `agent-output.md`

**User Monitoring**:

- Watch `agent:progress` events
- See tool use in real-time:
  - "Reading file: src/auth.ts"
  - "Writing file: src/login.ts"
  - "Executing command: npm test"
- View thinking indicators (extended reasoning)
- Send follow-up instructions if needed

**System Progress Events**:

- `agent:progress` (frequent updates)
- `agent:toolUse` (each tool invocation)
- Terminal output (if commands executed)

---

### Step 6: Completion

**Agent Completes Successfully**:

1. Generate summary of changes
2. Save output log
3. Emit `agent:complete` event
4. Move feature to "Waiting Approval" column
5. Emit `feature:statusChange` event
6. Show notification: "Feature '{title}' complete"

**Agent Fails**:

1. Capture error details
2. Save error to `feature.error`
3. Emit `agent:error` event
4. Feature stays in "In Progress" with error indicator
5. Show notification: "Feature '{title}' failed: {error}"

**User Options on Failure**:

- View error log
- Send instructions to retry
- Move back to Backlog
- Delete feature

---

### Step 7: Review Changes

**User Actions** (in Waiting Approval):

1. Click feature card to open details
2. View tabs:
   - **Output**: Agent's execution log
   - **Diff**: Git changes (file by file)
   - **Tests**: Test results (if run)
   - **Summary**: Agent's summary

3. Review Code Changes:
   - Navigate through changed files
   - View side-by-side diff
   - Check for:
     - Correctness
     - Code quality
     - Test coverage
     - Security issues
     - Performance concerns

4. Manual Testing (optional):
   - Open terminal in worktree
   - Run additional tests
   - Verify functionality

**Worktree Commands** (via Terminal or Worktree view):

```bash
# Switch to worktree
cd .automaker/worktrees/{featureId}

# Run tests
npm test

# Start dev server
npm run dev

# View changes
git diff master
```

---

### Step 8: Approval Decision

**Option A: Approve**

**User Actions**:

1. Click "Approve" button
2. Confirm approval

**System Actions**:

- Move feature to "Verified" column
- Emit `feature:statusChange` event
- Show notification: "Feature approved"
- Unblock dependent features

**Option B: Request Changes**

**User Actions**:

1. Click "Request Changes"
2. Provide feedback/instructions
3. Confirm

**System Actions**:

- Move feature back to "In Progress"
- Send feedback to agent (continue session)
- Agent iterates on changes

**Option C: Reject**

**User Actions**:

1. Click "Reject"
2. Provide reason
3. Confirm

**System Actions**:

- Move feature to Backlog
- Mark as needs rework
- Clean up worktree (optional)

---

### Step 9: Integration (Verified State)

**User Actions** (in Verified column):

**Option A: Merge Directly**

1. Click "Merge to Main"
2. Confirm merge
3. System executes:
   ```bash
   git checkout development
   git merge feature/{featureId}
   git worktree remove .automaker/worktrees/{featureId}
   ```

**Option B: Create Pull Request**

1. Click "Create PR"
2. Review PR details:
   - Title (auto-generated from feature)
   - Description (agent summary + feature description)
   - Reviewers (optional)
3. Click "Create"
4. System executes:
   ```bash
   gh pr create --title "..." --body "..."
   ```

**Option C: Manual Integration**

1. Use terminal for custom git operations
2. Keep worktree for further work
3. Mark feature as complete manually

---

## State Transitions

```
Backlog ──drag──► In Progress
   ▲                  │
   │                  │ (success)
   │                  ▼
   │           Waiting Approval
   │                  │
   │                  │ (approve)
   │                  ▼
   └──(reject)──  Verified
```

## Error Handling Flows

### Dependency Blocked

```
User drags to In Progress
    │
    ▼
Check Dependencies
    │
    ├─► All Verified → Proceed
    │
    └─► Some Blocked → Show Warning
            │
            ├─► User cancels → Stay in Backlog
            │
            └─► User forces → Add to queue (waits for deps)
```

### Concurrent Execution Limit

```
User drags to In Progress
    │
    ▼
Check Concurrency (max: 3)
    │
    ├─► < 3 running → Execute immediately
    │
    └─► = 3 running → Add to Queue
            │
            └─► When slot frees → Start automatically
```

### Agent Failure Mid-Execution

```
Agent encounters error
    │
    ├─► Recoverable → Retry automatically
    │
    └─► Fatal Error
            │
            ├─► Save error details
            ├─► Stay in "In Progress" with error flag
            ├─► Show notification
            └─► User decides:
                    ├─► Retry with instructions
                    ├─► Move to Backlog
                    └─► Delete feature
```

## Multi-Agent Execution (Spec Mode)

When planning mode is `spec` and plan has multiple tasks:

```
1. Plan generated with N tasks
2. User approves plan
3. System spawns N agents (one per task)
4. Agents execute in parallel
5. Each agent:
   - Works in same worktree
   - Coordinates via file locks
   - Reports progress independently
6. All complete → Feature moves to Waiting Approval
7. Any fails → Feature stays In Progress with partial work
```

## Related Flows

- [Agent Chat Flow](agent-chat-flow.md) - Interactive agent conversations
- [Dependency Management Flow](dependency-flow.md) - Managing feature dependencies
- [Auto Mode Flow](auto-mode-flow.md) - Automated sequential execution
- [Worktree Management Flow](worktree-flow.md) - Git worktree operations

## Sources

- apps/ui/src/components/views/board-view/
- apps/server/src/services/agent-service.ts
- apps/server/src/services/feature-loader.ts
- business/domain-model.md
