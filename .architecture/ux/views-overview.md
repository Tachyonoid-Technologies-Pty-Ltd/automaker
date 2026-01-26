# Views Overview

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (apps/ui/src/routes/, components/views/) -->
<!-- Status: generated -->

## Overview

Automaker provides 15+ specialized views accessible via sidebar navigation or keyboard shortcuts. Each view serves a specific purpose in the autonomous development workflow.

## Primary Views

### Board View

**Route**: `/board`
**Shortcut**: `K`
**Purpose**: Kanban board for managing feature workflow

**Features**:
- Drag-and-drop feature cards between columns
- 4 columns: Backlog, In Progress, Waiting Approval, Verified
- Visual feature cards with title, description, model, status
- Bulk operations (select multiple, bulk delete, bulk move)
- Search and filter features
- Dependency visualization on cards
- Image attachments displayed inline
- Quick actions (edit, delete, duplicate, move)

**Card Information**:
- Feature title and description preview
- Assigned AI model (Opus/Sonnet/Haiku)
- Planning mode badge
- Dependency count indicator
- Execution status (pending, running, completed)
- Error indicators
- Test results (pass/fail)

**Workflows**:
1. Create feature → Add to Backlog
2. Drag to In Progress → Agent executes
3. Review in Waiting Approval
4. Approve → Move to Verified

---

### Agent View

**Route**: `/agent`
**Shortcut**: `A`
**Purpose**: Interactive chat sessions with AI agents

**Features**:
- Persistent conversation sessions
- Message history across restarts
- Model selection (per session)
- Thinking level configuration
- Image attachment support
- Session management (create, rename, archive, delete)
- Session search and filtering
- Tags for organization
- Export conversation history

**Message Types**:
- User messages (text + images)
- Assistant responses (markdown formatted)
- Tool use indicators (file operations, commands)
- Thinking indicators (extended reasoning)
- Error messages
- System messages

**Chat Controls**:
- Send message (Enter or Cmd/Ctrl+Enter)
- Attach images (drag-drop or file picker)
- Clear conversation
- Stop generation
- Copy message text
- Regenerate response

**Session States**:
- Active (currently chatting)
- Idle (no active request)
- Dirty (has uncommitted work)
- Archived (hidden from main list)

---

### Spec View

**Route**: `/spec`
**Shortcut**: `D`
**Purpose**: Project specification editor with AI-powered generation

**Features**:
- XML-based project specification
- AI-generated spec from project analysis
- Syntax highlighting (CodeMirror)
- Real-time validation
- Auto-save
- Version history
- Template selection
- Export/import spec

**Spec Sections**:
- Project overview and goals
- User personas
- Feature list
- Technical requirements
- Architecture decisions
- Integration points
- Success criteria

**AI Assistance**:
- Generate spec from codebase analysis
- Enhance existing spec
- Suggest missing sections
- Extract features from spec

---

### Context View

**Route**: `/context`
**Shortcut**: `C`
**Purpose**: Manage context files automatically loaded into agent prompts

**Features**:
- File browser for `.automaker/context/`
- Create new context files (markdown, text)
- Edit files inline (CodeMirror)
- Upload files (drag-drop)
- Delete context files
- Preview markdown rendering
- File size indicators
- Last modified timestamps

**Supported Formats**:
- Markdown (.md) - Documentation
- Text (.txt) - Plain text notes
- Images (PNG, JPG) - Diagrams, screenshots
- Code files - Reference implementations

**Use Cases**:
- Coding standards and conventions
- Architecture documentation
- API specifications
- Setup instructions
- Common patterns and examples

---

### Settings View

**Route**: `/settings`
**Shortcut**: `S`
**Purpose**: Global and project configuration

**Settings Categories**:

**1. Appearance**
- Theme selection (25+ themes)
- UI font (sans-serif)
- Mono font (code/terminal)
- Font sizes
- Board background customization
- Sidebar width
- Audio notifications toggle

**2. Keyboard Shortcuts**
- View navigation shortcuts
- Action shortcuts
- Terminal shortcuts
- Customizable key bindings
- Conflict detection
- Reset to defaults

**3. Defaults**
- Default AI model
- Default planning mode
- Default thinking level
- Default reasoning effort
- Max concurrent features
- Skip tests by default

**4. Providers**
- Claude API configuration
- OpenRouter setup
- Custom provider endpoints
- API key management
- Provider templates

**5. Profiles**
- Custom AI profiles
- Model overrides
- Temperature settings
- System prompt customization
- Profile switching

**6. Advanced**
- Server log level
- Request logging
- Event hooks
- MCP server configuration
- Experimental features

---

### Terminal View

**Route**: `/terminal`
**Shortcut**: `T`
**Purpose**: Integrated terminal with tabs and splits

**Features**:
- Multiple terminal tabs
- Split panes (horizontal/vertical)
- Persistent sessions across restarts
- Customizable shell
- Font and color customization
- Search in terminal output
- Copy/paste support
- Clear screen
- Working directory per terminal

**Terminal Controls**:
- New tab (`Alt+T`)
- Split right (`Alt+D`)
- Split down (`Alt+S`)
- Close split/tab (`Alt+W`)
- Navigate splits (arrow keys)
- Zoom in/out (font size)

**Shell Integration**:
- Auto-detect shell (bash, zsh, fish, PowerShell)
- Custom shell configuration
- Environment variable support
- Current directory tracking

---

### Graph View

**Route**: `/graph`
**Shortcut**: `H`
**Purpose**: Visualize feature dependencies with interactive graph

**Features**:
- Interactive node-based graph
- Zoom and pan
- Auto-layout (dagre algorithm)
- Dependency edges with arrows
- Node colors by status
- Click node to view feature details
- Highlight dependency chains
- Export graph as image

**Node Information**:
- Feature title
- Status indicator
- Dependency count
- Model badge

**Graph Controls**:
- Zoom in/out
- Fit to screen
- Center view
- Toggle minimap
- Export PNG/SVG

**Use Cases**:
- Understand feature dependencies
- Identify blocking features
- Plan execution order
- Detect circular dependencies

---

## Secondary Views

### Ideation View

**Route**: `/ideation`
**Shortcut**: `I`
**Purpose**: Brainstorm and generate ideas with AI assistance

**Features**:
- Project structure analysis
- AI-powered feature suggestions
- Feature generation from ideas
- Analysis caching
- Export suggestions
- Regenerate suggestions

---

### Memory View

**Route**: `/memory`
**Shortcut**: `Y`
**Purpose**: View agent memory and conversation history

**Features**:
- Session browser
- Conversation search
- Timeline view
- Memory export
- Archive old sessions

---

### GitHub Issues View

**Route**: `/github-issues`
**Shortcut**: `G`
**Purpose**: Import and validate GitHub issues

**Features**:
- Issue browser
- Import as features
- Feasibility validation (AI-powered)
- Bulk import
- Filter by labels/milestones
- Sync status

---

### GitHub PRs View

**Route**: `/github-prs`
**Shortcut**: `R`
**Purpose**: View and manage GitHub pull requests

**Features**:
- PR list with status
- Merge from UI
- View changes
- PR details
- Comment integration

---

### Running Agents View

**Route**: `/running-agents`
**Purpose**: Monitor all active agents across projects

**Features**:
- Global agent activity view
- Progress indicators
- Stop agents
- View logs in real-time
- Project grouping
- Agent count per project

---

### Notifications View

**Route**: `/notifications`
**Purpose**: System notifications and alerts

**Features**:
- Notification center
- Dismissible notifications
- Notification history
- Filter by type (info, success, warning, error)
- Clear all

---

### Project Settings View

**Route**: `/project-settings`
**Purpose**: Project-specific settings (different from global Settings)

**Features**:
- Project defaults (model, planning mode)
- Git configuration
- Terminal defaults
- Board customization
- Max concurrency
- Custom system prompt

---

## Special Views

### Welcome/Dashboard View

**Route**: `/` or `/dashboard`
**Purpose**: Project selector and recent projects

**Features**:
- Recent projects list
- Pinned projects
- Create new project
- Import existing project
- Project search
- Quick actions (open, pin, trash)

---

### Setup View

**Route**: `/setup`
**Purpose**: Initial project setup wizard

**Steps**:
1. Select project directory
2. Verify git repository
3. Configure project settings
4. Set default model
5. Complete setup

---

### Login View

**Route**: `/login`
**Purpose**: Authentication (if enabled)

**Features**:
- API key input
- Remember credentials
- Authentication status

---

## View Navigation

### Sidebar

**Structure**:
```
┌────────────────┐
│ Project Picker │ ← Dropdown
├────────────────┤
│ Board       [K]│
│ Agent       [A]│
│ Spec        [D]│
│ Context     [C]│
│ Settings    [S]│
│ Terminal    [T]│
│ Graph       [H]│
│ Ideation    [I]│
│ Memory      [Y]│
│ GitHub Issues G│
│ GitHub PRs  [R]│
├────────────────┤
│ Running Agents │
│ Notifications  │
└────────────────┘
```

**Toggle**: `` ` `` (backtick) to show/hide sidebar

### Keyboard Navigation

All views accessible via keyboard shortcuts (customizable).

**Default Shortcuts**:
- `K` - Board
- `A` - Agent
- `D` - Spec
- `C` - Context
- `S` - Settings
- `T` - Terminal
- `H` - Graph
- `I` - Ideation
- `Y` - Memory
- `G` - GitHub Issues
- `R` - GitHub PRs

**Other Shortcuts**:
- `N` - New item in current view
- `O` - Open project
- `P` - Project picker
- `Q` - Previous project
- `E` - Next project
- `` ` `` - Toggle sidebar

## View States

### Common States

- **Loading** - Fetching data
- **Empty** - No items to display
- **Error** - Failed to load
- **Ready** - Displaying content

### Empty States

Each view has custom empty state with:
- Descriptive message
- Illustration/icon
- Call-to-action button
- Quick tips

**Examples**:
- Board: "No features yet. Create your first feature to get started."
- Agent: "Start a new conversation with an AI agent."
- Context: "Add context files to help agents understand your project."

## Responsive Design

**Breakpoints**:
- Mobile: < 768px (limited support)
- Tablet: 768px - 1024px
- Desktop: > 1024px (primary target)

**Adaptations**:
- Sidebar collapses on mobile
- Board switches to list view on small screens
- Terminal splits disabled on mobile
- Graph optimized for touch gestures

## Accessibility

**Keyboard Navigation**:
- Full keyboard support
- Focus indicators
- Skip links
- Keyboard shortcuts

**Screen Reader Support**:
- ARIA labels
- Semantic HTML
- Role attributes
- Live regions for dynamic content

**Visual**:
- High contrast themes available
- Configurable font sizes
- Color-blind friendly indicators
- Clear focus states

## Related Documentation

- [Keyboard Shortcuts](keyboard-shortcuts.md) - Complete shortcut reference
- [Themes](themes.md) - Theme system and customization
- [User Flows](user-flows/) - Detailed workflow documentation
- [Accessibility](accessibility.md) - Accessibility features

## Sources

- apps/ui/src/routes/
- apps/ui/src/components/views/
- apps/ui/src/store/app-store.ts
- README.md Available Views section
