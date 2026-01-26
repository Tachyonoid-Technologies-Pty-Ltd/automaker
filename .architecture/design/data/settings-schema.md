# Settings Schema

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (libs/types/src/settings.ts) -->
<!-- Status: generated -->

## Overview

Automaker uses two types of settings:

1. **Global Settings** - Stored in `{DATA_DIR}/settings.json` (default: `./data/settings.json`)
2. **Project Settings** - Stored in `{projectPath}/.automaker/settings.json`

Both use JSON format with version fields for schema migration.

## Global Settings

**Location**: `{DATA_DIR}/settings.json`

**Purpose**: User preferences that apply across all projects

**Schema**: Per `libs/types/src/settings.ts:794-1044`

### Structure Overview

```typescript
interface GlobalSettings {
  version: number;

  // Onboarding
  setupComplete: boolean;
  isFirstRun: boolean;
  skipClaudeSetup: boolean;

  // Theme & UI
  theme: ThemeMode;
  fontFamilySans?: string;
  fontFamilyMono?: string;
  terminalFontFamily?: string;
  sidebarOpen: boolean;
  chatHistoryOpen: boolean;

  // Feature Defaults
  maxConcurrency: number;
  defaultSkipTests: boolean;
  enableDependencyBlocking: boolean;
  skipVerificationInAutoMode: boolean;
  useWorktrees: boolean;
  defaultPlanningMode: PlanningMode;
  defaultRequirePlanApproval: boolean;
  defaultFeatureModel: PhaseModelEntry;

  // Audio
  muteDoneSound: boolean;

  // Logging
  serverLogLevel?: ServerLogLevel;
  enableRequestLogging?: boolean;

  // AI Models
  enableAiCommitMessages: boolean;
  phaseModels: PhaseModelConfig;

  // Providers
  enabledCursorModels: CursorModelId[];
  cursorDefaultModel: CursorModelId;
  enabledOpencodeModels?: OpencodeModelId[];
  opencodeDefaultModel?: OpencodeModelId;
  enabledDynamicModelIds?: string[];
  disabledProviders?: ModelProvider[];

  // Keyboard Shortcuts
  keyboardShortcuts: KeyboardShortcuts;

  // Projects
  projects: ProjectRef[];
  trashedProjects: TrashedProjectRef[];
  currentProjectId: string | null;
  projectHistory: string[];
  projectHistoryIndex: number;

  // File Browser
  lastProjectDir?: string;
  recentFolders: string[];
  worktreePanelCollapsed: boolean;

  // Sessions
  lastSelectedSessionByProject: Record<string, string>;

  // Window State (Electron)
  windowBounds?: WindowBounds;

  // Claude Agent SDK
  autoLoadClaudeMd?: boolean;
  skipSandboxWarning?: boolean;

  // Codex CLI
  codexAutoLoadAgents?: boolean;
  codexSandboxMode?: CodexSandboxMode;
  codexApprovalPolicy?: CodexApprovalPolicy;
  codexEnableWebSearch?: boolean;
  codexEnableImages?: boolean;
  codexAdditionalDirs?: string[];
  codexThreadId?: string;

  // MCP Servers
  mcpServers: MCPServerConfig[];

  // Editor & Terminal
  defaultEditorCommand: string | null;
  defaultTerminalId: string | null;

  // Customization
  promptCustomization?: PromptCustomization;

  // Skills & Subagents
  enableSkills?: boolean;
  skillsSources?: Array<'user' | 'project'>;
  enableSubagents?: boolean;
  subagentsSources?: Array<'user' | 'project'>;
  customSubagents?: Record<string, AgentDefinition>;

  // Event Hooks
  eventHooks?: EventHook[];

  // Claude-Compatible Providers
  claudeCompatibleProviders?: ClaudeCompatibleProvider[];

  // Auto Mode
  autoModeByWorktree?: Record<string, {
    maxConcurrency: number;
    branchName: string | null;
  }>;
}
```

### Key Fields

#### Theme & UI Configuration

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `theme` | ThemeMode | `dark` | Active color theme (40+ options) |
| `fontFamilySans` | string | `Geist Sans` | UI font family |
| `fontFamilyMono` | string | `Geist Mono` | Code/terminal font family |
| `terminalFontFamily` | string | `Menlo/Monaco` | Terminal-specific font |
| `sidebarOpen` | boolean | `true` | Sidebar visibility state |
| `chatHistoryOpen` | boolean | `false` | Chat history panel state |

#### Feature Generation Defaults

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `maxConcurrency` | number | `1` | Max concurrent agents |
| `defaultSkipTests` | boolean | `true` | Skip tests by default |
| `enableDependencyBlocking` | boolean | `true` | Block features with unmet dependencies |
| `skipVerificationInAutoMode` | boolean | `false` | Auto-verify in auto mode |
| `useWorktrees` | boolean | `true` | Use git worktrees for isolation |
| `defaultPlanningMode` | PlanningMode | `skip` | Default planning approach |
| `defaultRequirePlanApproval` | boolean | `false` | Require plan approval by default |
| `defaultFeatureModel` | PhaseModelEntry | `{model: 'claude-opus'}` | Default AI model for features |

#### Phase Model Configuration

| Field | Type | Description |
|-------|------|-------------|
| `phaseModels` | PhaseModelConfig | Per-phase model assignments |
| `phaseModels.enhancementModel` | PhaseModelEntry | Model for enhancements (default: sonnet) |
| `phaseModels.validationModel` | PhaseModelEntry | Model for validation (default: sonnet) |
| `phaseModels.specGenerationModel` | PhaseModelEntry | Model for spec generation (default: opus) |
| `phaseModels.featureGenerationModel` | PhaseModelEntry | Model for feature generation (default: sonnet) |
| `phaseModels.backlogPlanningModel` | PhaseModelEntry | Model for backlog planning (default: sonnet) |
| `phaseModels.projectAnalysisModel` | PhaseModelEntry | Model for project analysis (default: sonnet) |
| `phaseModels.suggestionsModel` | PhaseModelEntry | Model for AI suggestions (default: sonnet) |
| `phaseModels.memoryExtractionModel` | PhaseModelEntry | Model for memory extraction (default: haiku) |
| `phaseModels.commitMessageModel` | PhaseModelEntry | Model for commit messages (default: haiku) |

#### PhaseModelEntry Structure

```typescript
interface PhaseModelEntry {
  providerId?: string;      // For Claude-compatible provider models
  model: ModelId;           // Model ID (claude-*, cursor-*, codex-*, opencode-*)
  thinkingLevel?: ThinkingLevel;   // Claude extended thinking
  reasoningEffort?: ReasoningEffort; // Codex reasoning
}
```

#### Keyboard Shortcuts

```typescript
interface KeyboardShortcuts {
  board: string;           // Default: 'K'
  agent: string;           // Default: 'A'
  spec: string;            // Default: 'D'
  context: string;         // Default: 'C'
  settings: string;        // Default: 'S'
  projectSettings: string; // Default: 'Shift+S'
  terminal: string;        // Default: 'T'
  notifications: string;   // Default: 'X'
  toggleSidebar: string;   // Default: '`'
  addFeature: string;      // Default: 'N'
  addContextFile: string;  // Default: 'N'
  startNext: string;       // Default: 'G'
  newSession: string;      // Default: 'N'
  openProject: string;     // Default: 'O'
  projectPicker: string;   // Default: 'P'
  cyclePrevProject: string; // Default: 'Q'
  cycleNextProject: string; // Default: 'E'
  splitTerminalRight: string; // Default: 'Alt+D'
  splitTerminalDown: string;  // Default: 'Alt+S'
  closeTerminal: string;      // Default: 'Alt+W'
}
```

#### Project Management

| Field | Type | Description |
|-------|------|-------------|
| `projects` | ProjectRef[] | All active projects |
| `trashedProjects` | TrashedProjectRef[] | Deleted projects (recoverable) |
| `currentProjectId` | string \| null | Currently open project |
| `projectHistory` | string[] | Recent project IDs |
| `projectHistoryIndex` | number | Current position in history |

#### MCP Server Configuration

```typescript
interface MCPServerConfig {
  id: string;
  name: string;
  description?: string;
  type?: 'stdio' | 'sse' | 'http';
  command?: string;         // For stdio
  args?: string[];          // For stdio
  env?: Record<string, string>; // For stdio
  url?: string;             // For sse/http
  headers?: Record<string, string>; // For sse/http
  enabled?: boolean;
  tools?: MCPToolInfo[];
  toolsLastFetched?: string;
}
```

## Project Settings

**Location**: `{projectPath}/.automaker/settings.json`

**Purpose**: Project-specific overrides that don't affect other projects

**Schema**: Per `libs/types/src/settings.ts:1116-1196`

### Structure

```typescript
interface ProjectSettings {
  version: number;

  // Theme Override
  theme?: ThemeMode;
  fontFamilySans?: string;
  fontFamilyMono?: string;

  // Worktree Management
  useWorktrees?: boolean;
  currentWorktree?: { path: string | null; branch: string };
  worktrees?: WorktreeInfo[];

  // Board Customization
  boardBackground?: BoardBackgroundSettings;

  // Project Branding
  customIconPath?: string;

  // UI Visibility
  worktreePanelVisible?: boolean;
  showInitScriptIndicator?: boolean;

  // Worktree Behavior
  defaultDeleteBranchWithWorktree?: boolean;
  autoDismissInitScriptIndicator?: boolean;

  // Session Tracking
  lastSelectedSessionId?: string;

  // Claude Agent SDK Override
  autoLoadClaudeMd?: boolean;

  // Subagents Override
  customSubagents?: Record<string, AgentDefinition>;

  // Auto Mode Override
  automodeEnabled?: boolean;
  maxConcurrentAgents?: number;

  // Phase Model Overrides
  phaseModelOverrides?: Partial<PhaseModelConfig>;
}
```

### Board Background Settings

```typescript
interface BoardBackgroundSettings {
  imagePath: string | null;
  imageVersion?: number;
  cardOpacity: number;           // 0-1
  columnOpacity: number;         // 0-1
  columnBorderEnabled: boolean;
  cardGlassmorphism: boolean;
  cardBorderEnabled: boolean;
  cardBorderOpacity: number;     // 0-1
  hideScrollbar: boolean;
}
```

### Worktree Info

```typescript
interface WorktreeInfo {
  path: string;
  branch: string;
  isMain: boolean;
  hasChanges?: boolean;
  changedFilesCount?: number;
}
```

## Credentials

**Location**: `{DATA_DIR}/credentials.json`

**Purpose**: Sensitive API keys stored separately from settings

**Schema**: Per `libs/types/src/settings.ts:1052-1064`

```typescript
interface Credentials {
  version: number;
  apiKeys: {
    anthropic: string;
    google: string;
    openai: string;
  };
}
```

**Security**:
- Never exposed in UI or logs
- Separate file for restricted permissions
- `.gitignore` by default

## Constants

### Version Numbers

Per `libs/types/src/settings.ts:1228-1233`:

```typescript
SETTINGS_VERSION = 6
CREDENTIALS_VERSION = 1
PROJECT_SETTINGS_VERSION = 1
DEFAULT_MAX_CONCURRENCY = 1
```

### Type Definitions

#### ThemeMode

40+ themes (per `libs/types/src/settings.ts:31-66`):

```typescript
type ThemeMode =
  | 'system'
  | 'dark' | 'retro' | 'dracula' | 'nord' | 'monokai' | 'tokyonight'
  | 'solarized' | 'gruvbox' | 'catppuccin' | 'onedark' | 'synthwave'
  | 'red' | 'sunset' | 'gray' | 'forest' | 'ocean' | 'ember'
  | 'ayu-dark' | 'ayu-mirage' | 'matcha'
  | 'light' | 'cream' | 'solarizedlight' | 'github' | 'paper' | 'rose'
  | 'mint' | 'lavender' | 'sand' | 'sky' | 'peach' | 'snow' | 'sepia'
  | 'gruvboxlight' | 'nordlight' | 'blossom' | 'ayu-light'
  | 'onelight' | 'bluloco' | 'feather';
```

#### PlanningMode

```typescript
type PlanningMode = 'skip' | 'lite' | 'spec' | 'full';
```

#### ServerLogLevel

```typescript
type ServerLogLevel = 'error' | 'warn' | 'info' | 'debug';
```

#### ThinkingLevel

```typescript
type ThinkingLevel = 'none' | 'low' | 'medium' | 'high' | 'ultrathink';

const THINKING_TOKEN_BUDGET = {
  none: undefined,
  low: 1024,
  medium: 10000,
  high: 16000,
  ultrathink: 32000
};
```

## Example Global Settings

```json
{
  "version": 6,
  "setupComplete": true,
  "isFirstRun": false,
  "skipClaudeSetup": false,
  "theme": "tokyonight",
  "sidebarOpen": true,
  "chatHistoryOpen": false,
  "maxConcurrency": 3,
  "defaultSkipTests": false,
  "enableDependencyBlocking": true,
  "skipVerificationInAutoMode": false,
  "useWorktrees": true,
  "defaultPlanningMode": "spec",
  "defaultRequirePlanApproval": true,
  "defaultFeatureModel": {
    "model": "claude-opus",
    "thinkingLevel": "medium"
  },
  "muteDoneSound": false,
  "serverLogLevel": "info",
  "enableRequestLogging": true,
  "enableAiCommitMessages": true,
  "phaseModels": {
    "enhancementModel": { "model": "claude-sonnet" },
    "validationModel": { "model": "claude-sonnet" },
    "specGenerationModel": { "model": "claude-opus", "thinkingLevel": "high" },
    "featureGenerationModel": { "model": "claude-sonnet" },
    "backlogPlanningModel": { "model": "claude-sonnet" },
    "projectAnalysisModel": { "model": "claude-sonnet" },
    "suggestionsModel": { "model": "claude-sonnet" },
    "memoryExtractionModel": { "model": "claude-haiku" },
    "commitMessageModel": { "model": "claude-haiku" }
  },
  "keyboardShortcuts": {
    "board": "K",
    "agent": "A",
    "spec": "D",
    "context": "C",
    "settings": "S",
    "projectSettings": "Shift+S",
    "terminal": "T",
    "notifications": "X",
    "toggleSidebar": "`",
    "addFeature": "N",
    "addContextFile": "N",
    "startNext": "G",
    "newSession": "N",
    "openProject": "O",
    "projectPicker": "P",
    "cyclePrevProject": "Q",
    "cycleNextProject": "E",
    "splitTerminalRight": "Alt+D",
    "splitTerminalDown": "Alt+S",
    "closeTerminal": "Alt+W"
  },
  "projects": [
    {
      "id": "project-1",
      "name": "My App",
      "path": "/Users/me/projects/my-app",
      "lastOpened": "2026-01-25T10:00:00Z",
      "isFavorite": true,
      "icon": "Rocket"
    }
  ],
  "trashedProjects": [],
  "currentProjectId": "project-1",
  "projectHistory": ["project-1"],
  "projectHistoryIndex": 0,
  "recentFolders": ["/Users/me/projects"],
  "worktreePanelCollapsed": false,
  "lastSelectedSessionByProject": {
    "project-1": "session-abc-123"
  },
  "autoLoadClaudeMd": true,
  "skipSandboxWarning": false,
  "mcpServers": [],
  "defaultEditorCommand": null,
  "defaultTerminalId": null,
  "enableSkills": true,
  "skillsSources": ["user", "project"],
  "enableSubagents": true,
  "subagentsSources": ["user", "project"],
  "claudeCompatibleProviders": []
}
```

## Example Project Settings

```json
{
  "version": 1,
  "theme": "nord",
  "useWorktrees": true,
  "currentWorktree": {
    "path": "/path/to/worktree",
    "branch": "feature/auth"
  },
  "worktrees": [
    {
      "path": "/main/path",
      "branch": "main",
      "isMain": true,
      "hasChanges": false
    },
    {
      "path": "/path/to/worktree",
      "branch": "feature/auth",
      "isMain": false,
      "hasChanges": true,
      "changedFilesCount": 5
    }
  ],
  "boardBackground": {
    "imagePath": ".automaker/board-bg.jpg",
    "imageVersion": 1,
    "cardOpacity": 0.95,
    "columnOpacity": 0.9,
    "columnBorderEnabled": true,
    "cardGlassmorphism": true,
    "cardBorderEnabled": true,
    "cardBorderOpacity": 0.3,
    "hideScrollbar": false
  },
  "customIconPath": "project-icon.png",
  "worktreePanelVisible": true,
  "showInitScriptIndicator": true,
  "lastSelectedSessionId": "session-xyz-789",
  "autoLoadClaudeMd": true,
  "automodeEnabled": false,
  "maxConcurrentAgents": 2,
  "phaseModelOverrides": {
    "featureGenerationModel": {
      "model": "claude-opus",
      "thinkingLevel": "high"
    }
  }
}
```

## Migration Strategy

Settings files include `version` field for schema evolution:

- On version mismatch, server runs migration logic
- Migrations are additive (add fields with defaults, never remove)
- Backward compatibility maintained for at least 1 major version

## Related Documentation

- [Storage Architecture](storage-architecture.md) - File system organization
- [Settings API](../../integration/api-contracts/settings-api.md) - CRUD operations
- [Themes](../../ux/themes.md) - Theme catalog
- [Keyboard Shortcuts](../../ux/keyboard-shortcuts.md) - Shortcut reference

## Sources

- libs/types/src/settings.ts (GlobalSettings, ProjectSettings, Credentials interfaces)
- apps/server/src/services/settings-service.ts (Persistence logic)
- CLAUDE.md (Data directory structure)
