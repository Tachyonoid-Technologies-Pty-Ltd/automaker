# Glossary

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis + domain model -->
<!-- Status: generated -->

## Core Concepts

### Automaker

The autonomous AI development studio application itself. Transforms developers from manual coders into architects who orchestrate AI agents to build features.

### Agentic Coding

Development methodology where developers describe what to build and AI agents autonomously implement the code, tests, and documentation.

## Entities

### Feature

A unit of work to be implemented by an AI agent. Represented as a card on the Kanban board. Contains description, configuration, dependencies, and execution state.

### Agent

An AI-powered autonomous entity (Claude Agent SDK) that reads code, writes implementations, runs commands, and completes multi-step tasks without constant human intervention.

### Agent Session

A persistent conversational context with an AI agent for exploratory work, analysis, or Q&A. Sessions persist across application restarts.

### Worktree

An isolated git working directory where a feature's code changes are made. Created via `git worktree add`. Protects the master branch during AI execution.

### Project

A software codebase managed by Automaker. Contains features, settings, context files, and worktrees.

### Profile (AI Profile)

A custom AI agent configuration with specific model, temperature, system prompt, and provider settings. Allows different agent personalities or capabilities.

### Context File

Documentation stored in `.automaker/context/` that is automatically loaded into every agent prompt. Ensures AI always has project-specific knowledge.

## Feature Lifecycle

### Backlog

Kanban column containing defined features that are not yet started. Features wait here until moved to "In Progress".

### In Progress

Kanban column containing features currently being implemented by AI agents. Maximum concurrent executions configurable (default: 3).

### Waiting Approval

Kanban column containing features that have completed implementation but are awaiting human review and approval.

### Verified

Kanban column containing features that have been approved and integrated into the master codebase.

## AI Configuration

### Model

The Claude AI model used for execution. Options:

- **Opus**: Most capable, highest cost
- **Sonnet**: Balanced capability and cost (recommended)
- **Haiku**: Fastest, lowest cost

### Planning Mode

How the AI agent generates implementation plans:

- **Skip**: No plan, direct implementation
- **Lite**: Quick outline
- **Spec**: Task breakdown with multi-agent execution
- **Full**: Phased execution with detailed planning

### Thinking Level

Extended thinking depth for complex problem-solving:

- **None**: Standard processing
- **Medium**: Enhanced reasoning
- **Deep**: Complex algorithms
- **Ultra**: Maximum cognitive effort

### Reasoning Effort

Anthropic API parameter controlling extended thinking token budget:

- **Low**: Minimal extended thinking
- **Medium**: Moderate reasoning
- **High**: Maximum reasoning tokens

### Plan Approval

Optional human review gate after plan generation. When enabled, agent pauses after creating plan, waiting for user approval before implementation.

## Git Concepts

### Master Branch

The primary branch (`master`). Feature branches are created from and merged into `development`. Protected from direct AI changes through worktree isolation.

### Feature Branch

A git branch created for a specific feature. Named `feature/{featureId}`. Lives in the isolated worktree.

### Git Worktree

Git's feature for maintaining multiple working directories from a single repository. Automaker uses this to isolate AI changes.

### Worktree Path

The file system location of an isolated worktree. Default: `.automaker/worktrees/{featureId}/`

## Execution Concepts

### Agent Execution

The process of an AI agent implementing a feature. Includes reading requirements, planning, coding, testing, and summarizing results.

### Multi-Agent Execution

When planning mode is `spec`, multiple AI agents work in parallel, each implementing one task from the task breakdown.

### Auto Mode

Automated sequential execution of multiple features from the backlog. Features execute one after another until all are complete or concurrency limit reached.

### Task Pipeline

A series of tasks executed sequentially or in parallel. Used in spec planning mode to coordinate multi-agent work.

### Concurrent Execution

Multiple features executing simultaneously. Limited by `maxConcurrency` setting (default: 3).

### Dependency Blocking

A feature cannot start execution if it depends on other features that are not yet verified. Dependencies must complete first.

## Storage Concepts

### Data Directory (`DATA_DIR`)

Global storage location for settings, credentials, and session histories. Default: `./data`

### Project Directory (`.automaker/`)

Per-project storage in the project root. Contains features, context files, worktrees, and project-specific settings.

### Feature Directory

Storage for a single feature's data: `{projectPath}/.automaker/features/{featureId}/`

- `feature.json` - Metadata
- `agent-output.md` - AI output log
- `images/` - Attached images

### Context Directory

Storage for context files: `{projectPath}/.automaker/context/`
Files here are automatically loaded into agent prompts.

## Provider Concepts

### Provider

An AI backend service (Anthropic Claude, OpenRouter, custom). Provides the language model for agent execution.

### Claude Agent SDK

Official Anthropic SDK for building autonomous AI agents. Provides tool use, file operations, command execution, and multi-step reasoning.

### Claude Code CLI

Official Anthropic CLI tool for Claude API access. Automaker integrates with its authentication.

### Provider Template

Pre-configured provider settings (Anthropic official, OpenRouter, custom endpoint). Makes setup easier.

## UI Concepts

### Kanban Board

Visual drag-and-drop interface for managing feature workflow. Columns: Backlog, In Progress, Waiting Approval, Verified.

### View

A major UI section (Board, Agent, Spec, Context, Settings, Terminal, Graph, etc.). Accessible via keyboard shortcuts.

### Theme

Visual color scheme for the UI. 25+ themes available including dark, light, and high-contrast options.

### Keyboard Shortcut

Customizable key binding for navigation and actions. All shortcuts configurable in Settings view.

### Terminal Split

Division of terminal view into multiple panes. Supports horizontal and vertical splits with independent shell sessions.

## Technical Concepts

### Monorepo

A single repository containing multiple related packages. Automaker uses npm workspaces with `apps/` and `libs/`.

### Shared Package

A reusable package in `libs/` directory. Examples: `@automaker/types`, `@automaker/utils`, `@automaker/git-utils`

### Event Emitter

Pattern for publishing events that other components can subscribe to. Used for real-time updates.

### WebSocket

Bidirectional communication protocol enabling real-time streaming from server to frontend. Used for agent progress, terminal output, etc.

### Event-Driven Architecture

Architectural pattern where operations emit events that other components react to. Enables loose coupling and real-time UI updates.

### File-Based Storage

Data persistence strategy using JSON files instead of a database. Simplifies deployment and backup.

### Provider Pattern

Abstraction allowing multiple AI backends to be swapped without changing application code.

## Workflow Concepts

### Feature Definition

The process of creating a feature card: writing description, attaching images, selecting model, configuring planning mode, setting dependencies.

### Feature Execution

The complete lifecycle: moving to In Progress, worktree creation, agent implementation, testing, completion, review.

### Dependency Resolution

Calculating the correct execution order for features based on dependency graph. Ensures dependencies complete before dependents start.

### Plan Generation

When planning mode is spec or full, the AI first creates an implementation plan showing tasks, approach, and estimated effort.

### Plan Approval Gate

Human review step after plan generation. User reads plan and approves/rejects before implementation proceeds.

### Verification Workflow

Review process after feature completion: viewing git diff, checking test results, approving or requesting changes.

### Integration

Merging feature changes into development branch. Can be done via git merge or pull request.

## Security Concepts

### Path Sandboxing

Optional restriction of file operations to specific directories via `ALLOWED_ROOT_DIRECTORY` environment variable.

### Docker Isolation

Running Automaker in Docker container with no host filesystem access. Maximizes security by limiting AI agent scope.

### Credentials Storage

Encrypted storage of API keys in `{DATA_DIR}/credentials.json`. Never stored in project files.

### Authentication

Integration with Claude Code CLI authentication. API keys detected automatically from CLI config.

## Deployment Concepts

### Electron Mode

Desktop application mode where frontend and backend are bundled together. Runs locally on user's machine.

### Web Mode

Browser-based mode where frontend and backend are separate. Frontend served by Vite, backend by Express.

### Development Mode

Running with hot module reload (HMR) and debug tools enabled. Uses `npm run dev`.

### Production Build

Optimized build for distribution. Uses `npm run build:electron` or `npm run build`.

### Cross-Platform

Supporting multiple operating systems (macOS, Windows, Linux) from single codebase.

## Acronyms

| Acronym | Expansion                                      | Meaning                               |
| ------- | ---------------------------------------------- | ------------------------------------- |
| AI      | Artificial Intelligence                        | Machine intelligence powering agents  |
| SDK     | Software Development Kit                       | Reusable libraries for development    |
| API     | Application Programming Interface              | Programmatic interface to services    |
| CLI     | Command Line Interface                         | Terminal-based interface              |
| UI      | User Interface                                 | Visual interface for users            |
| UX      | User Experience                                | How users interact with system        |
| HMR     | Hot Module Replacement                         | Live code reload without page refresh |
| PTY     | Pseudo-Terminal                                | Virtual terminal for shell sessions   |
| WS      | WebSocket                                      | Real-time bidirectional communication |
| REST    | Representational State Transfer                | HTTP API architectural style          |
| JSON    | JavaScript Object Notation                     | Data serialization format             |
| UUID    | Universally Unique Identifier                  | Unique ID format                      |
| ISO     | International Organization for Standardization | Date format (ISO 8601)                |
| CRUD    | Create Read Update Delete                      | Basic data operations                 |

## Sources

- Domain model analysis
- libs/types/ type definitions
- README.md
- Code comments and documentation
