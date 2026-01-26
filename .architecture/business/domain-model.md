# Domain Model

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (libs/types/src/) -->
<!-- Status: generated -->

## Overview

Automaker's domain model centers around **Features** that are autonomously implemented by **AI Agents** in isolated **Git Worktrees**. The system manages the lifecycle of features through a Kanban-style workflow while maintaining safety through git isolation and optional plan approval gates.

## Core Entities

### Feature

The central entity representing a unit of work to be implemented by an AI agent.

**Source**: `libs/types/src/feature.ts`

```typescript
interface Feature {
  // Identity
  id: string;                    // Unique identifier (UUID)
  title?: string;                // Human-readable title
  category: string;              // Kanban column: backlog, in_progress, waiting_approval, verified

  // Description
  description: string;           // What to implement (supports markdown)
  descriptionHistory?: DescriptionHistoryEntry[]; // History of changes

  // Dependencies
  dependencies?: string[];       // IDs of features that must complete first
  priority?: number;             // Execution priority (higher = sooner)

  // AI Configuration
  model?: string;                // Claude model alias (opus, sonnet, haiku)
  thinkingLevel?: ThinkingLevel; // Thinking depth: none, medium, deep, ultra
  reasoningEffort?: ReasoningEffort; // Extended thinking token budget
  planningMode?: PlanningMode;   // skip, lite, spec, full

  // Execution
  status?: string;               // Runtime status: pending, running, completed, failed
  branchName?: string;           // Git branch name (undefined = use current worktree)
  skipTests?: boolean;           // Skip test execution

  // Plan Approval
  requirePlanApproval?: boolean; // Require human approval of plan
  planSpec?: {
    status: 'pending' | 'generating' | 'generated' | 'approved' | 'rejected';
    content?: string;            // Generated plan markdown
    version: number;             // Plan version number
    tasksCompleted?: number;     // Progress tracking
    tasksTotal?: number;
  };

  // Attachments
  imagePaths?: FeatureImagePath[]; // Screenshots, diagrams
  textFilePaths?: FeatureTextFilePath[]; // Additional context files

  // Outcomes
  spec?: string;                 // Generated specification
  summary?: string;              // Completion summary
  error?: string;                // Error message if failed

  // Audit
  startedAt?: string;            // ISO timestamp
  passes?: boolean;              // Test results
}
```

**Lifecycle States** (category field):

1. **Backlog** (`backlog`) - Defined, not yet started
2. **In Progress** (`in_progress`) - Agent actively implementing
3. **Waiting Approval** (`waiting_approval`) - Complete, awaiting review
4. **Verified** (`verified`) - Approved and integrated
5. *(Implicit)* **Cancelled** - Feature removed/cancelled

**Runtime States** (status field):

- `pending` - Queued for execution
- `running` - Currently executing
- `completed` - Execution finished
- `failed` - Execution failed with error
- `verified` - Approved by human

### Agent Session

Persistent conversational context with an AI agent for exploratory work.

**Source**: `libs/types/src/session.ts`

```typescript
interface AgentSession {
  id: string;                    // Unique identifier
  name: string;                  // User-defined session name
  projectPath: string;           // Associated project

  createdAt: string;             // ISO timestamp
  updatedAt: string;             // Last message timestamp
  messageCount: number;          // Total messages in conversation

  isArchived: boolean;           // Archived status
  isDirty?: boolean;             // Has work needing review
  tags?: string[];               // User-defined tags
}
```

**Purpose**:
- Exploratory conversations with AI
- Project analysis
- Code review
- Q&A sessions
- Persistent across application restarts

### Worktree

Isolated git worktree where feature implementation occurs.

**Source**: `libs/types/src/settings.ts`, `@automaker/git-utils`

```typescript
interface WorktreeInfo {
  featureId: string;             // Associated feature
  branchName: string;            // Git branch name
  path: string;                  // Absolute path to worktree
  createdAt: string;             // ISO timestamp
  status: 'active' | 'stale';    // Worktree health
}
```

**Git Pattern**:
```bash
# Created at
.automaker/worktrees/{featureId}/

# Branch name
feature/{featureId}

# Lifecycle
1. Create: git worktree add .automaker/worktrees/{featureId} -b feature/{featureId}
2. Use: Agent executes in worktree directory
3. Review: git diff main feature/{featureId}
4. Integrate: Merge or create PR
5. Cleanup: git worktree remove .automaker/worktrees/{featureId}
```

**Isolation Benefits**:
- Main branch protected during AI execution
- Parallel feature development (multiple worktrees)
- Easy rollback (delete worktree)
- Clean git history

### Project

A software codebase managed by Automaker.

**Source**: `libs/types/src/settings.ts`

```typescript
interface ProjectRef {
  path: string;                  // Absolute path to project root
  name: string;                  // Display name
  lastOpened: number;            // Timestamp
  isPinned?: boolean;            // Pinned to quick access
  color?: string;                // Display color
  description?: string;          // Optional description
}

interface ProjectSettings {
  /**
   * Per-project configuration stored at:
   * {projectPath}/.automaker/settings.json
   */
  defaultModel?: string;         // Default Claude model
  defaultPlanningMode?: PlanningMode;
  defaultThinkingLevel?: ThinkingLevel;
  defaultProvider?: string;      // AI provider
  defaultReasoningEffort?: ReasoningEffort;
  customSystemPrompt?: string;   // Project-specific system prompt
  maxConcurrency?: number;       // Max concurrent features
  gitConfig?: {
    defaultBranch?: string;      // Default branch name
    autoCommit?: boolean;
    autoPush?: boolean;
  };
  terminalConfig?: {
    defaultShell?: string;
    fontSize?: number;
    fontFamily?: string;
  };
  boardBackground?: BoardBackgroundSettings;
}
```

**Storage Structure**:
```
{projectPath}/
├── .automaker/
│   ├── settings.json          # Project-specific settings
│   ├── app_spec.txt           # Project specification (XML)
│   ├── features/{featureId}/  # Feature data
│   ├── context/               # Context files for AI
│   ├── worktrees/             # Active worktrees
│   └── ideation/
│       └── analysis.json      # Project structure analysis
```

### AI Profile

Custom AI agent configuration (deprecated in favor of Claude-Compatible Providers).

**Source**: `libs/types/src/settings.ts`

```typescript
interface ClaudeCompatibleProvider {
  id: string;                    // Unique identifier
  name: string;                  // Display name
  type: 'anthropic' | 'openrouter' | 'custom';

  baseUrl?: string;              // API endpoint (for custom)
  apiKeySource: 'credentials' | 'env'; // Where to get API key
  apiKeyEnvVar?: string;         // Environment variable name
  defaultModel: ClaudeModelAlias; // Default model alias
  customSystemPrompt?: string;   // Profile-specific prompt

  temperature?: number;
  maxTokens?: number;
  headers?: Record<string, string>; // Custom HTTP headers

  isDefault?: boolean;           // Default provider
  availableModels?: ProviderModel[]; // Models this provider offers
}
```

**Purpose**:
- Multiple API providers (Anthropic, OpenRouter, custom)
- Custom system prompts per provider
- Temperature/token overrides
- Model selection per provider

### Context File

Documentation automatically injected into AI agent prompts.

**Location**: `{projectPath}/.automaker/context/`

**Supported Formats**:
- `.md` - Markdown documentation
- `.txt` - Plain text
- Images - Screenshots, diagrams (PNG, JPG, etc.)

**Auto-Loading**:
1. All files in `.automaker/context/` automatically loaded
2. Prepended to every agent prompt
3. Ensures AI always has project context

**Common Context Files**:
- `coding-standards.md` - Project conventions
- `architecture.md` - System design
- `api-docs.md` - API specifications
- `setup.md` - Development environment
- `troubleshooting.md` - Common issues

## Entity Relationships

```
Project (1) ──┬──► (0..N) Feature
              │
              ├──► (0..N) AgentSession
              │
              ├──► (0..N) Worktree
              │
              ├──► (0..N) ContextFile
              │
              └──► (1) ProjectSettings

Feature (1) ──┬──► (0..1) Worktree
              │
              ├──► (0..N) Feature (dependencies)
              │
              ├──► (0..N) FeatureImagePath
              │
              └──► (0..N) FeatureTextFilePath

AgentSession (1) ──► (0..N) ConversationMessage

ClaudeCompatibleProvider (1) ──► (0..N) Feature (selected provider)
```

## Configuration Enums

### PlanningMode

Determines how AI agent generates implementation plans:

```typescript
type PlanningMode = 'skip' | 'lite' | 'spec' | 'full';
```

| Mode | Description | Use Case |
|------|-------------|----------|
| `skip` | Direct implementation without plan | Simple, well-defined tasks |
| `lite` | Quick plan outline | Medium complexity |
| `spec` | Task breakdown with multi-agent execution | Complex features needing parallel work |
| `full` | Phased execution with detailed planning | Large, multi-phase implementations |

### ThinkingLevel

Extended thinking depth for complex problem-solving:

```typescript
type ThinkingLevel = 'none' | 'medium' | 'deep' | 'ultra';
```

| Level | Token Budget | Use Case |
|-------|--------------|----------|
| `none` | Standard | Routine tasks |
| `medium` | Enhanced | Non-trivial problems |
| `deep` | Significant | Complex algorithms, architecture |
| `ultra` | Maximum | Cutting-edge research problems |

**Token Budgets**: See `THINKING_TOKEN_BUDGET` in `libs/types/src/settings.ts`

### ReasoningEffort

Anthropic API reasoning effort parameter:

```typescript
type ReasoningEffort = 'low' | 'medium' | 'high';
```

Maps to Claude API's extended thinking capability.

### ThemeMode

UI theme selection:

```typescript
type ThemeMode =
  | 'dark' | 'light'
  | 'dracula' | 'nord' | 'catppuccin-mocha'
  | 'github-dark' | 'github-light'
  | 'solarized-dark' | 'solarized-light'
  | 'high-contrast-dark' | 'high-contrast-light'
  // ... 25+ themes
```

### ModelProvider

AI provider backend:

```typescript
type ModelProvider = 'claude' | 'codex' | 'cursor' | 'opencode';
```

## Business Rules

### Feature Execution Rules

1. **Dependency Resolution**
   - Features cannot start if dependencies are not verified
   - Circular dependencies are prevented
   - Dependency graph calculated via `@automaker/dependency-resolver`

2. **Concurrency Limits**
   - Default: Maximum 3 concurrent feature executions
   - Configurable per project
   - Prevents resource exhaustion and API rate limits

3. **Plan Approval Gate**
   - When `requirePlanApproval: true`, feature pauses after plan generation
   - User must approve before implementation proceeds
   - Approval tracked in `planSpec.status`

4. **Worktree Isolation**
   - Each feature executes in isolated git worktree
   - Protects main branch from AI changes
   - Automatic cleanup on completion/cancellation

5. **Status Transitions**
   - Valid: `backlog` → `in_progress` → `waiting_approval` → `verified`
   - Features can be moved backwards (e.g., verified → in_progress for rework)
   - Cancelled features removed from board

### Agent Session Rules

1. **Persistence**
   - Sessions persist across application restarts
   - Stored in `{DATA_DIR}/agent-sessions/{sessionId}.json`
   - Full conversation history preserved

2. **Dirty Sessions**
   - `isDirty: true` indicates work needs review
   - Prevents accidental session closure
   - User must explicitly acknowledge

3. **Archiving**
   - Archived sessions hidden from main list
   - Can be restored
   - Not deleted automatically

### Context Loading Rules

1. **Auto-Load**
   - All files in `.automaker/context/` loaded automatically
   - Loaded on every agent execution
   - No explicit reference needed

2. **Supported Formats**
   - Markdown, plain text, images
   - Binary files ignored
   - Large files (>1MB) warned

3. **Injection Order**
   - Context files prepended to system prompt
   - User description appended after context

## Aggregate Roots

In Domain-Driven Design terms:

- **Feature** - Aggregate root for feature lifecycle
- **AgentSession** - Aggregate root for conversation history
- **Project** - Aggregate root for project configuration

## Value Objects

- `FeatureImagePath` - Immutable image reference
- `FeatureTextFilePath` - Immutable text file reference
- `DescriptionHistoryEntry` - Immutable description snapshot
- `WorktreeInfo` - Immutable worktree metadata

## Domain Events

Key events emitted by the system:

- `agent:start` - Feature execution started
- `agent:progress` - Progress update during execution
- `agent:complete` - Feature execution completed
- `agent:error` - Execution failed
- `feature:statusChange` - Feature moved between columns
- `feature:update` - Feature metadata updated
- `plan:generated` - Implementation plan generated
- `plan:approved` - User approved plan
- `worktree:created` - Git worktree created
- `worktree:removed` - Git worktree cleaned up

## Related Documentation

- [Business Rules](business-rules.md) - Detailed rule specifications
- [Workflows](workflows/) - Process flow diagrams
- [State Machines](state-machines/) - State transition diagrams
- [Glossary](glossary.md) - Domain terminology

## Sources

- `libs/types/src/feature.ts`
- `libs/types/src/session.ts`
- `libs/types/src/settings.ts`
- `apps/server/src/services/feature-loader.ts`
- `apps/server/src/services/agent-service.ts`
