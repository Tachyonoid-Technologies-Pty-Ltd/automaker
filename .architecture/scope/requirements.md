# Formal Requirements

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis + domain inference -->
<!-- Status: generated -->

## Overview

This document specifies the formal requirements for Automaker, an autonomous AI development studio. Requirements are organized by functional area and priority.

## Requirements Taxonomy

**Priority Levels**:

- **Must Have (P0)**: Core functionality required for MVP
- **Should Have (P1)**: Important features for usability
- **Could Have (P2)**: Nice-to-have enhancements
- **Won't Have (P3)**: Explicitly out of scope

**Requirement IDs**: FR-{category}-{number}

- **FR**: Functional Requirement
- **NFR**: Non-Functional Requirement

## Functional Requirements

### FR-1: Feature Management

**FR-1.1: Create Feature** (P0)

- **Description**: User shall be able to create a new feature with title, description, category, and options
- **Input**:
  - Title (string, optional)
  - Description (string, required)
  - Category (enum: backlog, in_progress, waiting_approval, verified)
  - Model (enum: haiku, sonnet, opus)
  - Planning Mode (enum: skip, lite, spec, full)
  - Thinking Level (enum: none, low, medium, high, ultrathink)
  - Dependencies (array of feature IDs, optional)
- **Output**: Created feature object with unique ID
- **Acceptance**:
  - Feature persisted to `.automaker/features/{id}/feature.json`
  - Feature appears in Kanban board
  - Feature ID is unique (UUID)

**FR-1.2: List Features** (P0)

- **Description**: User shall be able to view all features for a project
- **Output**: Array of features grouped by category
- **Acceptance**:
  - Features loaded from `.automaker/features/*/feature.json`
  - Features displayed in Kanban columns
  - Drag-and-drop between categories

**FR-1.3: Update Feature** (P0)

- **Description**: User shall be able to modify feature metadata
- **Input**: Feature ID, fields to update
- **Output**: Updated feature object
- **Acceptance**:
  - Changes persisted to feature.json
  - UI updates immediately
  - Last updated timestamp set

**FR-1.4: Delete Feature** (P1)

- **Description**: User shall be able to delete a feature and its associated data
- **Input**: Feature ID
- **Output**: Confirmation of deletion
- **Acceptance**:
  - Feature directory removed from `.automaker/features/{id}/`
  - Feature removed from Kanban board
  - Associated worktree cleaned up (if exists)

**FR-1.5: Move Feature Between Categories** (P0)

- **Description**: User shall be able to change feature category via drag-and-drop or context menu
- **Input**: Feature ID, new category
- **Output**: Updated feature
- **Acceptance**:
  - Category persisted to feature.json
  - Feature moves to new column in UI
  - State transitions validated (e.g., can't move to verified without completion)

### FR-2: Agent Execution

**FR-2.1: Execute Feature** (P0)

- **Description**: System shall execute AI agent to implement feature
- **Input**: Feature ID
- **Process**:
  1. Load feature metadata
  2. Create git worktree for isolation
  3. Load context files (CLAUDE.md, etc.)
  4. Generate agent prompt
  5. Execute agent via Claude Agent SDK
  6. Stream output in real-time
  7. Save conversation history
- **Output**: Agent execution result
- **Acceptance**:
  - Worktree created at `.automaker/worktrees/{id}/`
  - Agent has access to tool use (read_file, write_file, execute_command)
  - Output streamed via WebSocket
  - Execution completes or error handled

**FR-2.2: Stop Execution** (P0)

- **Description**: User shall be able to interrupt running agent execution
- **Input**: Execution ID (session ID)
- **Output**: Confirmation of stop
- **Acceptance**:
  - Agent process terminated
  - Partial output saved
  - Worktree preserved (for review)
  - User notified of stop

**FR-2.3: View Agent Output** (P0)

- **Description**: User shall be able to view real-time agent output
- **Output**: Stream of agent messages, tool use, results
- **Acceptance**:
  - Text output displayed in real-time
  - Tool use shown (file read, file write, command execution)
  - Syntax highlighting for code
  - Auto-scroll to latest output

**FR-2.4: Send Message to Agent** (P1)

- **Description**: User shall be able to send messages to running agent
- **Input**: Message text
- **Output**: Message added to conversation
- **Acceptance**:
  - Message sent to agent
  - Agent response displayed
  - Conversation context maintained

**FR-2.5: View Agent History** (P1)

- **Description**: User shall be able to view past agent sessions
- **Output**: List of sessions with metadata (date, feature, duration)
- **Acceptance**:
  - Sessions loaded from `DATA_DIR/agent-sessions/`
  - Session metadata displayed (timestamp, feature, message count)
  - Clicking session loads full conversation

**FR-2.6: Clear Agent History** (P2)

- **Description**: User shall be able to clear agent conversation history
- **Input**: Session ID or "all"
- **Output**: Confirmation of deletion
- **Acceptance**:
  - Session file removed from disk
  - UI updated

### FR-3: Planning Modes

**FR-3.1: Skip Planning Mode** (P0)

- **Description**: Agent shall execute immediately without planning phase
- **Behavior**:
  - No plan created
  - Direct tool use execution
  - No approval required
- **Acceptance**:
  - Execution starts immediately after feature creation
  - No plan displayed
  - Agent output begins streaming

**FR-3.2: Lite Planning Mode** (P0)

- **Description**: Agent shall create quick outline then proceed immediately
- **Behavior**:
  - Agent generates bullet-point outline
  - Outline displayed (non-blocking)
  - Execution continues without waiting
- **Acceptance**:
  - Outline generated in < 30 seconds
  - Outline displayed in UI sidebar
  - Execution doesn't wait for approval

**FR-3.3: Spec Planning Mode** (P0)

- **Description**: Agent shall create detailed plan and wait for user approval
- **Behavior**:
  - Agent generates detailed specification
  - Plan saved to `.automaker/features/{id}/plan.md`
  - Execution blocked until user approval
  - User can approve, modify, or reject plan
- **Acceptance**:
  - Plan includes architecture, steps, testing strategy
  - Approval buttons displayed (Approve, Modify, Reject)
  - Execution starts only after approval
  - Modified plan saved before execution

**FR-3.4: Full Planning Mode** (P1)

- **Description**: Multiple agents shall create plans in parallel, then execute in parallel
- **Behavior**:
  - Planning agent creates master plan
  - Frontend agent plans UI implementation
  - Backend agent plans server implementation
  - Plans consolidated into master plan
  - Wait for user approval
  - Execute agents in parallel
- **Acceptance**:
  - Multiple agents spawned concurrently
  - Plans consolidated logically
  - Master plan displayed for approval
  - Parallel execution with coordinated updates

### FR-4: Git Integration

**FR-4.1: Create Worktree** (P0)

- **Description**: System shall create git worktree for isolated feature execution
- **Input**: Feature ID, branch name
- **Output**: Worktree path
- **Acceptance**:
  - Worktree created at `.automaker/worktrees/{id}/`
  - Git branch created: `feature-{id}`
  - Worktree shares git object database
  - Metadata saved to worktree meta.json

**FR-4.2: Delete Worktree** (P0)

- **Description**: System shall clean up worktree after feature completion or cancellation
- **Input**: Worktree path
- **Output**: Confirmation of deletion
- **Acceptance**:
  - `git worktree remove` executed
  - `git branch -D` executed (if configured)
  - `.automaker/worktrees/{id}/` directory removed
  - No orphaned worktrees remain

**FR-4.3: Generate Git Diff** (P0)

- **Description**: System shall generate diff of changes in worktree
- **Input**: Worktree path
- **Output**: Git diff output
- **Acceptance**:
  - Diff generated between feature branch and base branch
  - Diff displayed in UI
  - Diff syntax highlighted
  - Diff stats (files changed, insertions, deletions)

**FR-4.4: Git Status** (P1)

- **Description**: User shall be able to view git status of worktree
- **Output**: Git status output
- **Acceptance**:
  - Modified files listed
  - Untracked files listed
  - Staged files indicated
  - Branch name displayed

**FR-4.5: Git Log** (P2)

- **Description**: User shall be able to view git commit history
- **Input**: Limit (number of commits)
- **Output**: Git log output
- **Acceptance**:
  - Commit history displayed
  - Commit hashes, messages, authors shown
  - Date/timestamp displayed

### FR-5: Context Management

**FR-5.1: List Context Files** (P0)

- **Description**: User shall be able to view context files in project
- **Output**: List of `.md` files in `.automaker/context/`
- **Acceptance**:
  - Files listed with names and sizes
  - File creation/modification dates shown
  - Files previewable (first N lines)

**FR-5.2: Create Context File** (P0)

- **Description**: User shall be able to create context file
- **Input**: Filename, content
- **Output**: Created file
- **Acceptance**:
  - File created at `.automaker/context/{filename}.md`
  - File appears in context list
  - Markdown syntax supported

**FR-5.3: Edit Context File** (P0)

- **Description**: User shall be able to edit context file
- **Input**: Filename, new content
- **Output**: Updated file
- **Acceptance**:
  - File content updated
  - Changes persisted to disk
  - Markdown preview available

**FR-5.4: Delete Context File** (P1)

- **Description**: User shall be able to delete context file
- **Input**: Filename
- **Output**: Confirmation of deletion
- **Acceptance**:
  - File removed from `.automaker/context/`
  - File removed from list
  - Agent prompts no longer include file

**FR-5.5: Load Context into Prompt** (P0)

- **Description**: System shall automatically load context files into agent prompts
- **Behavior**: Context files injected before feature description
- **Acceptance**:
  - All `.automaker/context/*.md` files loaded
  - File content injected into prompt
  - Context clearly separated from feature description
  - Large files truncated or summarized (if > token limit)

### FR-6: Settings Management

**FR-6.1: View Global Settings** (P0)

- **Description**: User shall be able to view global application settings
- **Output**: Settings object
- **Acceptance**:
  - Settings loaded from `DATA_DIR/settings.json`
  - Settings grouped by category (appearance, behavior, profiles)
  - Current values displayed

**FR-6.2: Update Global Settings** (P0)

- **Description**: User shall be able to modify global settings
- **Input**: Settings object (partial)
- **Output**: Updated settings
- **Acceptance**:
  - Changes persisted to `DATA_DIR/settings.json`
  - UI reflects changes immediately
  - Invalid settings rejected with error message

**FR-6.3: Manage API Keys** (P0)

- **Description**: User shall be able to manage API keys for AI providers
- **Input**: Provider name, API key
- **Output**: Confirmation of save
- **Acceptance**:
  - Keys stored in `DATA_DIR/credentials.json`
  - File permissions set to 0600 (user read/write only)
  - Keys never logged or displayed in full
  - Keys validated before saving

**FR-6.4: Manage Profiles** (P1)

- **Description**: User shall be able to create AI profiles with predefined settings
- **Input**: Profile name, model, planning mode, thinking level
- **Output**: Created profile
- **Acceptance**:
  - Profile added to settings.profiles array
  - Profile selectable when creating feature
  - Default profile configurable

**FR-6.5: Manage Keyboard Shortcuts** (P1)

- **Description**: User shall be able to customize keyboard shortcuts
- **Input**: Action name, key combination
- **Output**: Updated shortcut
- **Acceptance**:
  - Shortcut saved to settings.keyboardShortcuts
  - Shortcut functional in UI
  - Conflict detection (warn if shortcut already used)
  - Platform-specific shortcuts (macOS vs Windows/Linux)

**FR-6.6: Manage Themes** (P1)

- **Description**: User shall be able to select UI theme
- **Input**: Theme name
- **Output**: Applied theme
- **Acceptance**:
  - Theme applied immediately
  - 40+ themes available (20+ dark, 20+ light)
  - Custom theme creation supported
  - Theme persists across restarts

**FR-6.7: View Project Settings** (P2)

- **Description**: User shall be able to view project-specific settings
- **Output**: Project settings object
- **Acceptance**:
  - Settings loaded from `.automaker/settings.json`
  - Overrides global settings
  - Project-specific defaults shown

**FR-6.8: Update Project Settings** (P2)

- **Description**: User shall be able to modify project-specific settings
- **Input**: Settings object
- **Output**: Updated settings
- **Acceptance**:
  - Changes persisted to `.automaker/settings.json`
  - Project-specific overrides global
  - Affects only current project

### FR-7: Terminal

**FR-7.1: Open Terminal** (P1)

- **Description**: User shall be able to open interactive terminal session
- **Output**: Terminal emulator window
- **Acceptance**:
  - Terminal spawned in project directory (or worktree)
  - Interactive shell (bash, zsh, powershell)
  - Real-time input/output streaming
  - Terminal persists until closed

**FR-7.2: Execute Command in Terminal** (P1)

- **Description**: User shall be able to execute shell commands
- **Input**: Command string
- **Output**: Command output
- **Acceptance**:
  - Command executed in working directory
  - stdout and stderr displayed
  - Exit code shown
  - Command history available

**FR-7.3: Resize Terminal** (P2)

- **Description**: User shall be able to resize terminal window
- **Input**: Rows, columns
- **Output**: Resized terminal
- **Acceptance**:
  - Terminal size updated
  - Programs receive correct terminal size
  - Layout adapts to resize

**FR-7.4: Close Terminal** (P1)

- **Description**: User shall be able to close terminal session
- **Output**: Confirmation of close
- **Acceptance**:
  - Terminal process terminated
  - Resources freed
  - UI updates

### FR-8: Project Management

**FR-8.1: Select Project** (P0)

- **Description**: User shall be able to select project directory
- **Input**: Directory path
- **Output**: Selected project
- **Acceptance**:
  - Directory validated (must be git repository)
  - Project path stored in settings
  - Features loaded for project
  - UI updates to show project

**FR-8.2: Create Project** (P1)

- **Description**: User shall be able to create new project
- **Input**: Project name, directory path
- **Output**: Created project
- **Acceptance**:
  - Directory created
  - Git repository initialized
  - `.automaker/` directory created
  - Initial context files created

**FR-8.3: View Project List** (P1)

- **Description**: User shall be able to view recently used projects
- **Output**: List of projects
- **Acceptance**:
  - Recent projects loaded from settings
  - Project names and paths shown
  - Last accessed date displayed
  - Projects reorderable by recency

### FR-9: Dependency Management

**FR-9.1: View Feature Dependencies** (P1)

- **Description**: User shall be able to view dependency graph of features
- **Output**: Dependency graph visualization
- **Acceptance**:
  - Features shown as nodes
  - Dependencies shown as edges
  - Circular dependencies highlighted
  - Graph interactive (click to focus)

**FR-9.2: Resolve Dependencies** (P1)

- **Description**: System shall resolve feature execution order based on dependencies
- **Input**: List of features with dependencies
- **Output**: Ordered list (topological sort)
- **Acceptance**:
  - Features ordered to satisfy dependencies
  - Circular dependencies detected and reported
  - Dependent features execute after dependencies
  - Parallel execution where possible

**FR-9.3: Set Feature Dependencies** (P1)

- **Description**: User shall be able to specify feature dependencies
- **Input**: Feature ID, array of dependency feature IDs
- **Output**: Updated feature
- **Acceptance**:
  - Dependencies saved to feature.json
  - Cyclic dependencies prevented
  - Dependency graph updated
  - Auto-mode respects dependencies

**FR-9.4: Execute Features in Order** (P1)

- **Description**: Auto-mode shall execute features in dependency order
- **Input**: List of feature IDs
- **Output**: Execution results
- **Acceptance**:
  - Dependencies resolved topologically
  - Features executed sequentially or in parallel (as allowed)
  - Failed dependencies block dependent features
  - Progress displayed

### FR-10: Analysis and Documentation

**FR-10.1: Analyze Project Structure** (P2)

- **Description**: System shall analyze project structure and generate documentation
- **Input**: Project path
- **Output**: Project analysis JSON
- **Acceptance**:
  - Directory structure analyzed
  - Files categorized by type
  - Frameworks detected
  - Dependencies listed
  - Analysis saved to `.automaker/analysis.json`

**FR-10.2: Generate Project Specification** (P2)

- **Description**: User shall be able to create project specification document
- **Input**: Project description, tech stack, architecture notes
- **Output**: Generated specification
- **Acceptance**:
  - Spec saved to `.automaker/spec.md`
  - Spec editable in UI
  - Spec used for context by agents

**FR-10.3: View Agent Session Metadata** (P1)

- **Description**: User shall be able to view metadata about agent sessions
- **Output**: Session metadata list
- **Acceptance**:
  - Sessions loaded from `DATA_DIR/sessions-metadata.json`
  - Metadata includes: date, feature, duration, model, tokens used
  - Sessions filterable/sortable
  - Sessions clickable to view full conversation

## Non-Functional Requirements

### NFR-1: Performance

**NFR-1.1: Response Time** (P0)

- **Description**: UI shall respond to user actions within specified time
- **Requirements**:
  - Feature creation: < 1 second
  - Feature list load: < 2 seconds (up to 1000 features)
  - Agent output streaming: < 100ms latency
  - Settings updates: < 500ms
  - Navigation: < 500ms

**NFR-1.2: Agent Execution** (P0)

- **Description**: Agent shall execute features within reasonable time
- **Requirements**:
  - Simple features (skip mode): 1-5 minutes
  - Medium features (spec mode): 5-15 minutes
  - Complex features (full mode): 15-60 minutes
  - Timeout after 2 hours (configurable)

**NFR-1.3: Scalability** (P1)

- **Description**: System shall support typical project sizes
- **Requirements**:
  - Up to 1000 features per project
  - Up to 10,000 files in repository
  - Up to 100 agent sessions retained
  - Feature list: < 2 seconds load time
  - Agent session list: < 1 second load time

### NFR-2: Reliability

**NFR-2.1: Uptime** (P1)

- **Description**: Server shall be available for use
- **Requirements**:
  - Server startup time: < 5 seconds
  - Graceful shutdown on SIGTERM
  - Automatic restart on crash (if configured)
  - No memory leaks (24+ hour operation)

**NFR-2.2: Data Integrity** (P0)

- **Description**: User data shall not be lost or corrupted
- **Requirements**:
  - Atomic file writes (temp file + rename)
  - No data loss on crash
  - Graceful handling of disk full errors
  - Backup/restore procedures documented

**NFR-2.3: Error Handling** (P0)

- **Description**: System shall handle errors gracefully
- **Requirements**:
  - All errors caught and logged
  - User-friendly error messages
  - Error categories (agent, git, file, network)
  - Recovery procedures suggested

**NFR-2.4: Git Safety** (P0)

- **Description**: System shall never break master branch
- **Requirements**:
  - All agent operations in worktrees
  - Main branch never modified by agent
  - Worktree validation before operations
  - Rollback procedures documented

### NFR-3: Usability

**NFR-3.1: Learnability** (P0)

- **Description**: New users shall be able to use Automaker effectively
- **Requirements**:
  - Setup wizard completes in < 5 minutes
  - First feature executes successfully
  - Documentation available for all features
  - Tooltips and inline help

**NFR-3.2: Accessibility** (P2)

- **Description**: UI shall be accessible to users with disabilities
- **Requirements**:
  - Keyboard navigation for all features
  - Screen reader support
  - High contrast mode support
  - Font size customization

**NFR-3.3: Internationalization** (P3)

- **Description**: System shall support multiple languages (future)
- **Requirements**:
  - Externalize all UI strings
  - Date/time formatting locale-aware
  - Number formatting locale-aware
  - NOTE: English-only for MVP

### NFR-4: Security

**NFR-4.1: API Key Protection** (P0)

- **Description**: API keys shall be stored securely
- **Requirements**:
  - Credentials file permissions: 0600
  - Keys never logged
  - Keys never displayed in full (mask portions)
  - Support for environment variables

**NFR-4.2: Path Traversal Prevention** (P0)

- **Description**: System shall prevent path traversal attacks
- **Requirements**:
  - All file paths validated
  - Worktree operations confined to worktree
  - `ALLOWED_ROOT_DIRECTORY` enforced (if set)
  - Symlinks not followed outside allowed paths

**NFR-4.3: Command Injection Prevention** (P0)

- **Description**: System shall prevent command injection
- **Requirements**:
  - Shell commands escaped/sanitized
  - No arbitrary command execution from user input
  - Agent commands executed in controlled environment
  - Dangerous commands warned (rm, format, etc.)

**NFR-4.4: Authentication** (P2)

- **Description**: System shall authenticate users (future)
- **Requirements**:
  - NOTE: No authentication for MVP (local-only)
  - Future: OAuth support
  - Future: Multi-user support

### NFR-5: Compatibility

**NFR-5.1: Platform Support** (P0)

- **Description**: System shall support major operating systems
- **Requirements**:
  - Windows 10/11
  - macOS 12+
  - Linux (Ubuntu 20.04+, Debian 11+, Fedora 35+)

**NFR-5.2: Node.js Version** (P0)

- **Description**: System shall require specific Node.js version
- **Requirements**:
  - Node.js 18.x LTS or 20.x LTS
  - Version check on startup
  - Clear error message if wrong version

**NFR-5.3: Git Version** (P0)

- **Description**: System shall require git with worktree support
- **Requirements**:
  - Git 2.17+ (worktree support)
  - Git executable in PATH
  - Version check on startup

**NFR-5.4: Browser Support** (P0)

- **Description**: Web UI shall support modern browsers
- **Requirements**:
  - Chrome/Edge 90+
  - Firefox 88+
  - Safari 14+
  - No IE support

### NFR-6: Maintainability

**NFR-6.1: Code Quality** (P1)

- **Description**: Codebase shall maintain quality standards
- **Requirements**:
  - TypeScript strict mode enabled
  - ESLint rules configured
  - Code formatted with Prettier
  - Test coverage > 70%

**NFR-6.2: Documentation** (P1)

- **Description**: Code shall be well-documented
- **Requirements**:
  - All public APIs documented with TSDoc
  - Complex algorithms explained
  - Architecture documentation maintained
  - README with setup instructions

**NFR-6.3: Testing** (P1)

- **Description**: System shall have automated tests
- **Requirements**:
  - Unit tests for utilities
  - Integration tests for API endpoints
  - E2E tests for critical paths
  - Tests run in CI/CD

**NFR-6.4: Logging** (P1)

- **Description**: System shall log sufficient information for debugging
- **Requirements**:
  - Structured logging (JSON)
  - Log levels: error, warn, info, debug
  - Logs written to file
  - Logs rotate to prevent disk fill

## Constraints

### Technical Constraints

**TC-1: Technology Stack** (P0)

- Frontend: React 19, Vite 7, TypeScript 5.9
- Backend: Node.js, Express 5, TypeScript 5.9
- AI: Anthropic Claude Agent SDK
- Storage: File-based JSON (no database)

**TC-2: Deployment Model** (P0)

- Local execution only (localhost)
- Single-user (no multi-tenancy)
- No cloud services required

**TC-3: Git Requirement** (P0)

- Projects must be git repositories
- Git 2.17+ required for worktree support
- Git must be available in PATH

### Business Constraints

**BC-1: Development Resources** (P0)

- Small development team
- Limited budget (uses paid APIs)
- Timeline: MVP in 3-6 months

**BC-2: API Costs** (P0)

- Anthropic API costs apply
- User must provide own API key
- No cost estimation guarantees

**BC-3: Liability** (P0)

- AI-generated code is user's responsibility
- No warranty on code quality
- User must review before merging

## Acceptance Criteria

### MVP Criteria (P0 Requirements)

**Must Have for MVP**:

- ✅ User can create feature
- ✅ Agent executes feature (with tools)
- ✅ Output streamed in real-time
- ✅ Git worktree isolation working
- ✅ Settings management (API keys, themes)
- ✅ Planning modes (skip, lite, spec)
- ✅ Context file loading
- ✅ Kanban board view
- ✅ Error handling and logging
- ✅ Setup wizard

### Success Criteria

**Quantitative**:

- Time to first feature: < 10 minutes
- Agent success rate: > 95%
- API key security: 100% (no exposures)
- Git safety: 0 master branch breaks
- UI responsiveness: 60 FPS

**Qualitative**:

- User satisfaction: > 4/5
- Code quality: Approvable in PR review
- Documentation: Complete for all features
- Usability: Setup completes without errors

## Verification

### Testing Strategy

**Unit Tests**:

- All utilities (@automaker/\*)
- Service layer (AgentService, FeatureLoader)
- Provider implementations (ClaudeProvider)

**Integration Tests**:

- API endpoints
- Agent execution flow
- Git operations
- Settings persistence

**E2E Tests**:

- Critical user paths (create feature, execute, review)
- Setup wizard
- API key entry

### Validation Methods

**FR Validation**:

- Manual testing of each requirement
- Automated test coverage
- User acceptance testing

**NFR Validation**:

- Performance testing (load, stress)
- Security audit
- Accessibility audit
- Platform testing (Windows, macOS, Linux)

## Related Documentation

- [Problem Statement](problem-statement.md) - Project goals and vision
- [Architecture Overview](../design/architecture-overview.md) - System design
- [API Contracts](../integration/api-contracts/) - Detailed API specs

## Sources

- Code analysis of `apps/server/src/routes/` - API endpoints
- Code analysis of `apps/ui/src/` - UI functionality
- Code analysis of `libs/` - Shared utilities
- Package.json metadata - Dependencies and scripts
- Inferred requirements from code structure

## Status

Generated as part of KFID documentation adoption. Subject to refinement based on stakeholder review.
