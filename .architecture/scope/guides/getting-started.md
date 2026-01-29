# Getting Started with Automaker

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis + CLAUDE.md -->
<!-- Status: generated -->

## Overview

Automaker is an autonomous AI development studio that uses AI agents (powered by Claude) to implement features in isolated git worktrees. This guide will help you get started from installation to your first feature.

## Prerequisites

### Required

- **Node.js**: v20 or higher
- **npm**: v10 or higher
- **Git**: v2.25 or higher (for worktree support)
- **Anthropic API Key**: Get from https://console.anthropic.com/settings/keys

### Optional

- **Docker**: For containerized deployment
- **Electron**: Automatically installed for desktop mode

## Installation

### Clone and Install

```bash
# Clone repository
git clone https://github.com/AutoMaker-Org/automaker.git
cd automaker

# Install dependencies
npm install

# Build shared packages (required first)
npm run build:packages
```

### Verify Installation

```bash
# Check that builds complete successfully
npm run build

# Run tests to verify setup
npm run test:server
```

## First-Time Setup

### 1. Set Up Authentication

**Option A: Claude Code CLI (Recommended)**

If you have Claude Code CLI installed:

```bash
# Authenticate with Claude Code CLI
# This shares credentials with Automaker
claude auth login
```

**Option B: Environment Variable**

```bash
# Set API key in environment
export ANTHROPIC_API_KEY='sk-ant-api03-...'
```

**Option C: Manual Entry**

- Launch Automaker
- Navigate to Settings → API Keys
- Enter your Anthropic API key
- Click Save

### 2. Launch Automaker

**Web Browser Mode**:

```bash
npm run dev:web
```

Opens at http://localhost:3007

**Desktop App Mode**:

```bash
npm run dev:electron
```

Launches Electron window

### 3. Complete Setup Wizard

On first launch, you'll see the setup wizard:

1. **Welcome Screen**
   - Click "Get Started"

2. **API Key Configuration**
   - If not already configured, enter API key
   - Or click "Skip" if using Claude Code CLI auth

3. **Choose Default Model**
   - Haiku (fast, economical)
   - Sonnet (balanced, recommended)
   - Opus (powerful, thorough)

4. **Setup Complete**
   - Click "Start Using Automaker"

## Create Your First Project

### 1. Open Project Picker

- Click "Open Project" or press `O`
- Or click project picker in sidebar

### 2. Select Project Directory

- Navigate to your git repository
- Click "Open" or "Select Folder"

### 3. Initialize Automaker

Automaker creates `.automaker/` directory in your project:

```
your-project/
├── .automaker/
│   ├── features/      # Feature storage
│   ├── context/       # AI agent context files
│   ├── settings.json  # Project settings
│   └── spec.md        # Project specification
├── src/
└── package.json
```

**Important**: Add to `.gitignore`:

```
.automaker/
```

### 4. Project Appears

- Project now visible in sidebar
- Dashboard shows empty state
- Ready to create features

## Create Your First Feature

### 1. Navigate to Board

Press `K` or click "Board" in sidebar

### 2. Create Feature

Click "New Feature" or press `Ctrl/Cmd+N`

### 3. Fill Feature Form

**Title** (optional):

```
Add user authentication
```

**Description** (required):

```markdown
Implement JWT-based authentication with the following:

- User registration endpoint (POST /api/auth/register)
- Login endpoint (POST /api/auth/login)
- JWT token generation and validation
- Protected routes middleware
- Refresh token mechanism

Acceptance Criteria:

- Users can register with email/password
- Users can login and receive JWT token
- Protected routes require valid token
- Tokens expire after 1 hour
- Refresh tokens valid for 7 days
```

**Configuration**:

- Model: Sonnet (recommended)
- Planning Mode: spec (generates plan before coding)
- Require Plan Approval: ✓ (review before execution)
- Thinking Level: medium (extended reasoning)

**Attachments** (optional):

- Drag-drop screenshots, diagrams, or reference files

### 4. Create Feature

Click "Create Feature"

Feature card appears in **Backlog** column

## Execute Your First Feature

### 1. Move to In Progress

Drag feature card to **In Progress** column

Or right-click → "Move to In Progress"

### 2. System Actions (Automatic)

1. **Dependency Check**: Verifies no blocking dependencies
2. **Worktree Creation**: Creates isolated git worktree
3. **Context Loading**: Loads `.automaker/context/` files into agent prompt
4. **Agent Initialization**: Starts Claude Agent SDK session
5. **Plan Generation** (if spec/full mode):
   - Agent analyzes requirements
   - Generates implementation plan
   - Displays plan for review

### 3. Review Plan (If Approval Required)

**Plan appears with**:

- Task breakdown
- Implementation approach
- Files to modify
- Estimated complexity

**Options**:

- **Approve**: Agent proceeds with implementation
- **Reject**: Feature moves back to Backlog
- **Send Instructions**: Provide feedback, regenerate plan

### 4. Implementation (Automatic)

Agent executes plan:

- Reads relevant files
- Analyzes existing code
- Writes new code / modifies existing
- Runs tests (unless skipped)
- Generates summary

**Monitor Progress**:

- Real-time updates in feature card
- Tool use indicators ("Reading file: src/auth.ts")
- Terminal output (optional)

### 5. Review Changes

Feature moves to **Waiting Approval** column

**View Tabs**:

- **Output**: Agent's execution log
- **Diff**: Git changes (file by file)
- **Tests**: Test results (if run)
- **Summary**: Agent's summary

**Review Code**:

```bash
# Navigate to worktree
cd .automaker/worktrees/{featureId}

# View changes
git diff master

# Run tests
npm test

# Start dev server
npm run dev
```

### 6. Approve or Request Changes

**Option A: Approve**

- Click "Approve"
- Feature moves to **Verified** column

**Option B: Request Changes**

- Click "Request Changes"
- Provide feedback
- Feature returns to **In Progress**
- Agent iterates on changes

**Option C: Reject**

- Click "Reject"
- Feature returns to **Backlog**

### 7. Merge Changes

From **Verified** column:

**Option A: Merge to Development**

```bash
git checkout development
git merge feature/{featureId}
git worktree remove .automaker/worktrees/{featureId}
```

**Option B: Create Pull Request**

- Click "Create PR"
- Review PR details
- Click "Create"
- System uses `gh` CLI

**Option C: Manual Integration**

- Use terminal for custom operations
- Keep worktree for further work

## Next Steps

### Explore Core Features

1. **Agent Chat** (`A`)
   - Interactive conversations with AI
   - Ask questions about codebase
   - Get architecture advice

2. **Project Spec** (`D`)
   - AI-generated project specification
   - Documents goals, features, architecture

3. **Context Files** (`C`)
   - Add coding standards
   - Architecture documentation
   - API specifications

4. **Settings** (`S`)
   - Customize theme
   - Configure keyboard shortcuts
   - Set default models

### Learn Advanced Features

- [Planning Modes Guide](planning-modes.md) - skip, lite, spec, full
- [Auto Mode Guide](auto-mode.md) - Automated sequential execution
- [Dependency Management](dependencies.md) - Feature dependencies
- [Context Files](context-files.md) - Best practices
- [MCP Servers](mcp-servers.md) - Extend agent capabilities

### Configure for Your Workflow

- [Keyboard Shortcuts](../../ux/keyboard-shortcuts.md) - Customize shortcuts
- [Themes](../../ux/themes.md) - 40+ color schemes
- [Phase Models](phase-models.md) - Per-task model selection
- [Deployment Options](deployment.md) - Web, Electron, Docker

## Common Issues

### API Authentication Fails

**Symptom**: "Invalid API key" or "Unauthorized"

**Solution**:

1. Verify API key is correct
2. Check `DATA_DIR/credentials.json`
3. Or set `ANTHROPIC_API_KEY` environment variable
4. Restart server after changes

### Git Worktree Creation Fails

**Symptom**: "Failed to create worktree"

**Solution**:

1. Ensure project is a git repository: `git status`
2. Commit or stash uncommitted changes
3. Check disk space for worktree
4. Verify git version ≥ 2.25

### Feature Stuck in "In Progress"

**Symptom**: Feature shows "running" but no progress

**Solution**:

1. Check server logs for errors
2. Verify API key has quota remaining
3. Stop and restart feature execution
4. Check network connectivity

### Port Already in Use

**Symptom**: "Port 3008 already in use"

**Solution**:

```bash
# Change port via environment variable
PORT=3009 npm run dev:web
```

Or kill process using port:

```bash
# macOS/Linux
lsof -ti:3008 | xargs kill -9

# Windows
netstat -ano | findstr :3008
taskkill /PID <PID> /F
```

## Getting Help

### Documentation

- [User Flows](../../ux/user-flows/) - Detailed workflows
- [Views Overview](../../ux/views-overview.md) - UI reference
- [API Contracts](../../integration/api-contracts/) - API documentation

### Community

- GitHub Issues: https://github.com/AutoMaker-Org/automaker/issues
- Discussions: https://github.com/AutoMaker-Org/automaker/discussions

### Troubleshooting

- [Troubleshooting Guide](troubleshooting.md) - Common problems
- [FAQ](faq.md) - Frequently asked questions

## Related Documentation

- [Planning Modes](planning-modes.md) - Understanding planning options
- [Best Practices](best-practices.md) - Tips for success
- [Configuration Reference](configuration.md) - All settings explained
- [Deployment Guide](deployment.md) - Production setup

## Sources

- CLAUDE.md (Common commands)
- README.md (Installation instructions)
- apps/ui/src/components/setup-wizard/ (Setup flow)
- Feature lifecycle user flow documentation
