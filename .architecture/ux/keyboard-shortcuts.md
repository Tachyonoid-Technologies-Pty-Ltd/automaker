# Keyboard Shortcuts

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (libs/types/src/settings.ts) -->
<!-- Status: generated -->

## Overview

Automaker provides comprehensive keyboard navigation with **fully customizable shortcuts**. All shortcuts can be reconfigured in Settings → Keyboard Shortcuts.

## Default Shortcuts

### View Navigation

| Shortcut | Action | Description |
|----------|--------|-------------|
| `K` | Open Board | Navigate to Kanban board view |
| `A` | Open Agent | Navigate to AI agent chat view |
| `D` | Open Spec | Navigate to project specification editor |
| `C` | Open Context | Navigate to context files manager |
| `S` | Open Settings | Navigate to global settings |
| `P` (or `Shift+P`) | Open Project Settings | Navigate to project-specific settings |
| `T` | Open Terminal | Navigate to integrated terminal |
| `N` | Open Notifications | Navigate to notification center |
| `H` | Open Graph | Navigate to feature dependency graph |
| `I` | Open Ideation | Navigate to ideation and analysis view |
| `Y` | Open Memory | Navigate to agent memory/history |
| `G` | Open GitHub Issues | Navigate to GitHub issues view |
| `R` | Open GitHub PRs | Navigate to GitHub pull requests view |

### UI Controls

| Shortcut | Action | Description |
|----------|--------|-------------|
| `` ` `` (Backtick) | Toggle Sidebar | Show/hide navigation sidebar |
| `Ctrl/Cmd+N` | Add Feature | Create new feature (context-dependent) |
| `Ctrl/Cmd+Shift+C` | Add Context File | Create new context file |
| `Ctrl/Cmd+Enter` | Start Next | Begin next feature in queue |
| `Ctrl/Cmd+Shift+N` | New Session | Create new agent chat session |

### Project Navigation

| Shortcut | Action | Description |
|----------|--------|-------------|
| `O` | Open Project | Open project picker dialog |
| `P` | Project Picker | Alternative shortcut for project picker |
| `Q` | Previous Project | Cycle to previous project in list |
| `E` | Next Project | Cycle to next project in list |

### Terminal Controls

| Shortcut | Action | Description |
|----------|--------|-------------|
| `Alt+D` | Split Right | Create vertical split (terminal on right) |
| `Alt+S` | Split Down | Create horizontal split (terminal below) |
| `Alt+W` | Close Terminal | Close current terminal split or tab |
| `Alt+T` | New Tab | Create new terminal tab |
| `Ctrl/Cmd+Shift+F` | Find in Terminal | Search terminal output |
| `Ctrl/Cmd+L` | Clear Terminal | Clear terminal screen |

### Agent Chat

| Shortcut | Action | Description |
|----------|--------|-------------|
| `Enter` | Send Message | Send message (if in single-line mode) |
| `Shift+Enter` | New Line | Insert line break in message |
| `Ctrl/Cmd+Enter` | Force Send | Send message (always works) |
| `Escape` | Stop Generation | Stop AI response generation |
| `Ctrl/Cmd+K` | Clear Chat | Clear current conversation |

### Board View

| Shortcut | Action | Description |
|----------|--------|-------------|
| `Ctrl/Cmd+N` | New Feature | Create new feature card |
| `Ctrl/Cmd+F` | Search Features | Focus search bar |
| `Delete` | Delete Selected | Delete selected feature(s) |
| `Ctrl/Cmd+A` | Select All | Select all features |
| `Escape` | Deselect All | Clear selection |

### Context View

| Shortcut | Action | Description |
|----------|--------|-------------|
| `Ctrl/Cmd+N` | New File | Create new context file |
| `Ctrl/Cmd+O` | Upload File | Open file picker to upload |
| `Ctrl/Cmd+S` | Save File | Save current file (if editing) |
| `Delete` | Delete File | Delete selected context file |

### General

| Shortcut | Action | Description |
|----------|--------|-------------|
| `Ctrl/Cmd+,` | Open Settings | Alternative way to open settings |
| `Ctrl/Cmd+R` | Refresh View | Reload current view data |
| `F5` | Hard Refresh | Reload entire application |
| `Ctrl/Cmd+Q` | Quit Application | Close Automaker (Electron mode) |

## Platform-Specific

### macOS

- `Cmd` key used instead of `Ctrl`
- `Option` key used instead of `Alt`
- `Cmd+Q` quits application
- Native menu shortcuts available

### Windows/Linux

- `Ctrl` key for most shortcuts
- `Alt` key for alternate actions
- `Alt+F4` closes application (Windows)

## Customization

### Editing Shortcuts

1. Navigate to **Settings** (`S`)
2. Select **Keyboard Shortcuts** section
3. Click on any shortcut field
4. Press desired key combination
5. Conflicts automatically detected
6. Click **Save** to apply changes

### Key Combination Format

**Modifiers**:
- `Ctrl` / `Cmd` (Command on macOS)
- `Alt` / `Option`
- `Shift`
- `Meta` (Windows key / Command)

**Syntax**: `Modifier+Key`

**Examples**:
- `Ctrl+N` - Control + N
- `Cmd+Shift+P` - Command + Shift + P
- `Alt+F` - Alt + F

**Multiple Modifiers**: `Ctrl+Shift+Alt+K`

### Conflict Resolution

When assigning a shortcut already in use:

1. **Warning Displayed**: "Shortcut already assigned to [Action]"
2. **Options**:
   - Choose different shortcut
   - Reassign (clears previous binding)
   - Cancel

### Reset to Defaults

**Settings → Keyboard Shortcuts → Reset All**

Restores all shortcuts to default values.

## Context-Aware Shortcuts

Some shortcuts behave differently based on current context:

| Shortcut | Context | Behavior |
|----------|---------|----------|
| `Ctrl/Cmd+N` | Board View | Create new feature |
| `Ctrl/Cmd+N` | Agent View | Create new session |
| `Ctrl/Cmd+N` | Context View | Create new context file |
| `Ctrl/Cmd+N` | Terminal View | New terminal tab |
| `Enter` | Agent Chat | Send message |
| `Enter` | Terminal | Execute command |
| `Enter` | Feature Editor | New line |

## Accessibility

### Keyboard-Only Navigation

**Full keyboard support** for all features:
- Tab navigation through UI elements
- Arrow keys for list/grid navigation
- Space/Enter for activation
- Escape for cancellation

### Focus Indicators

All focusable elements have visible focus indicators:
- Blue outline for inputs
- Highlighted borders for buttons
- Selected state for list items

### Skip Links

**Alt+S**: Skip to main content (bypasses navigation)

## Tips & Best Practices

### Efficient Workflow

**Common Flow**:
1. `O` - Select project
2. `K` - View board
3. `Ctrl+N` - Create feature
4. `Alt+Enter` - Move to In Progress
5. `T` - Monitor in terminal
6. `A` - Chat with agent for help

### Power User Tricks

**Quick Project Switching**:
- `Q` / `E` - Cycle through recent projects
- `O` then type name - Fuzzy search projects

**Terminal Mastery**:
- `Alt+D` → `Alt+D` - Three vertical splits
- `Alt+T` - New tab for different task
- `Ctrl+L` - Clear before important command

**Multi-Feature Management**:
- `Ctrl+A` - Select all features
- Drag to bulk move
- `Ctrl+Click` - Multi-select specific features

## Shortcut Cheat Sheet

**Print-Friendly Reference**:

```
┌─────────────────────────────────────────────────┐
│         AUTOMAKER KEYBOARD SHORTCUTS            │
├─────────────────────────────────────────────────┤
│ VIEWS                                           │
│  K - Board      A - Agent      D - Spec         │
│  C - Context    S - Settings   T - Terminal     │
│  H - Graph      I - Ideation   Y - Memory       │
│  G - GitHub Issues    R - GitHub PRs            │
│                                                 │
│ NAVIGATION                                      │
│  ` - Toggle Sidebar    O - Open Project         │
│  Q - Prev Project      E - Next Project         │
│                                                 │
│ ACTIONS                                         │
│  Ctrl+N - New (context-dependent)               │
│  Ctrl+Enter - Start/Send                        │
│  Escape - Cancel/Stop                           │
│                                                 │
│ TERMINAL                                        │
│  Alt+D - Split Right   Alt+S - Split Down       │
│  Alt+W - Close         Alt+T - New Tab          │
└─────────────────────────────────────────────────┘
```

## Disabled Shortcuts

Some shortcuts intentionally not implemented:

- `Ctrl+W` / `Cmd+W` - Reserved for browser/OS
- `Ctrl+T` / `Cmd+T` - Reserved for browser tabs
- `F11` - Reserved for fullscreen
- `Alt+F4` - Reserved for OS window close (Windows)

## Related Documentation

- [Views Overview](views-overview.md) - Detailed view descriptions
- [User Flows](user-flows/) - Common workflows
- [Accessibility](accessibility.md) - Accessibility features

## Sources

- libs/types/src/settings.ts (KeyboardShortcuts interface)
- apps/ui/src/hooks/use-keyboard-shortcuts.ts
- apps/ui/src/components/settings/keyboard-shortcuts-panel.tsx
