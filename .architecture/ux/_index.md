# UX

Documentation of **user experience**, **user interface**, and **interaction design**.

## Purpose

This folder contains user flows, wireframes, accessibility guidelines, and UI patterns that define how users interact with Automaker.

## Contents

| File | Description | Status |
|------|-------------|--------|
| [user-flows/](user-flows/) | User workflows and interaction flows | To be created |
| [views-overview.md](views-overview.md) | All views and their purposes | To be created |
| [keyboard-shortcuts.md](keyboard-shortcuts.md) | Complete keyboard navigation reference | To be created |
| [themes.md](themes.md) | Theme system and customization | To be created |
| [accessibility.md](accessibility.md) | Accessibility features and standards | To be created |
| [wireframes/](wireframes/) | UI mockups and layouts | To be created |

## Available Views

Automaker provides 11+ specialized views:

| View | Shortcut | Purpose |
|------|----------|---------|
| Board | `K` | Kanban board for feature management |
| Agent | `A` | Interactive chat with AI agents |
| Spec | `D` | Project specification editor |
| Context | `C` | Manage context files for AI |
| Settings | `S` | Configure themes, shortcuts, profiles |
| Terminal | `T` | Integrated terminal with tabs/splits |
| Graph | `H` | Visualize feature dependencies |
| Ideation | `I` | Brainstorm with AI assistance |
| Memory | `Y` | View agent memory/history |
| GitHub Issues | `G` | Import and validate issues |
| GitHub PRs | `R` | Manage pull requests |
| Running Agents | - | Monitor all active agents |

## Key User Flows

### 1. Feature Creation Flow
1. Click "New Feature" or press `N` in Board view
2. Enter title, description, attach images
3. Select model (Opus/Sonnet/Haiku) and planning mode
4. Configure thinking level if needed
5. Add dependencies if required
6. Save to Backlog

### 2. Feature Execution Flow
1. Drag feature from Backlog to In Progress
2. Agent automatically assigned
3. Optional: Approve generated plan (spec/full modes)
4. Watch real-time progress
5. Review in Waiting Approval
6. Approve to move to Verified

### 3. Agent Chat Flow
1. Navigate to Agent view (`A`)
2. Start new session or resume existing
3. Select AI profile
4. Chat with agent for exploratory work
5. Session persists across restarts

### 4. Dependency Management Flow
1. Create feature A
2. Create feature B
3. Set B to depend on A
4. B cannot execute until A verified
5. Graph view shows dependency chain

## Keyboard Navigation

All shortcuts customizable in Settings:

### Navigation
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

### UI Controls
- `` ` `` - Toggle sidebar
- `N` - New item in current view
- `O` - Open project
- `P` - Project picker

### Project Navigation
- `Q` - Previous project
- `E` - Next project

### Terminal
- `Alt+D` - Split right
- `Alt+S` - Split down
- `Alt+W` - Close split
- `Alt+T` - New tab

## Theme System

25+ themes available:
- Dark themes: Default Dark, Dracula, Nord, Catppuccin, etc.
- Light themes: Default Light, GitHub Light, etc.
- Contrast themes: High Contrast Dark/Light

Themes configured in Settings view.

## Accessibility Features

- Full keyboard navigation
- Customizable keyboard shortcuts
- Accessible Radix UI components
- Screen reader support (via Radix)
- High contrast themes available

## Sources

- apps/ui/src/components/views/
- apps/ui/src/routes/
- apps/ui/src/store/
- README.md Available Views section
