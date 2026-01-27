# Deep Dive Analysis: Multi-Endpoint Provider Configuration System

## Executive Summary

**Current State**: Automaker **ALREADY HAS** a provider configuration system that supports multiple endpoints (Anthropic, z.ai GLM, MiniMax, OpenRouter).

**What You Want**: Add flexible login options where users can configure:

1. Direct Anthropic API key
2. Alternative endpoints (z.ai, MiniMax, OpenRouter)
3. Easy UI for managing multiple providers

**Finding**: **The system you want already exists!** You just need to use it through the Settings UI.

---

## Current Architecture Deep Dive

### 1. Provider Configuration System

**Storage Location**: `data/settings.json`

**Data Structure**:

```typescript
interface ClaudeCompatibleProvider {
  id: string; // UUID
  name: string; // Display name
  providerType: 'anthropic' | 'glm' | 'minimax' | 'openrouter' | 'custom';
  baseUrl: string; // API endpoint URL
  apiKeySource: 'inline' | 'env' | 'credentials';
  apiKey?: string; // API key (if inline)
  useAuthToken?: boolean; // Use ANTHROPIC_AUTH_TOKEN
  timeoutMs?: number; // Request timeout
  disableNonessentialTraffic?: boolean;
  models: ProviderModel[]; // Available models
  enabled?: boolean; // Active (default: true)
}

interface ProviderModel {
  id: string; // Model ID (e.g., "glm-4.7")
  displayName: string; // Display name
  mapsToClaudeModel?: 'haiku' | 'sonnet' | 'opus';
  capabilities?: {
    supportsVision?: boolean;
    supportsThinking?: boolean;
    maxThinkingLevel?: ThinkingLevel;
  };
}
```

### 2. Provider Resolution Flow

```
User selects model (e.g., "glm-4.7")
    ↓
getProviderByModelId() searches providers
    ↓
Finds provider with matching model.id
    ↓
Returns:
  - provider config (baseUrl, apiKey, etc.)
  - resolved Claude model (for SDK)
  - credentials (if needed)
    ↓
ClaudeProvider.executeQuery()
    ↓
Calls query() from @anthropic-ai/claude-agent-sdk
    ↓
SDK makes HTTP request to configured baseUrl
```

### 3. Current UI Components

**Location**: Settings → Providers → Claude

**Components**:

- `ClaudeSettingsTab` - Main settings container
- `ProviderToggle` - Enable/disable provider visibility
- `ClaudeCliStatus` - CLI authentication status
- `ApiProfilesSection` - **CRITICAL: This is where you manage providers**
- `ApiKeysSection` - API key management

---

## What Already Exists

### Pre-Configured Provider Templates

**File**: `libs/types/src/settings.ts` (around line 700+)

**Available Templates**:

```typescript
const CLAUDE_PROVIDER_TEMPLATES = [
  {
    name: 'Direct Anthropic',
    providerType: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    defaultApiKeySource: 'env',
    defaultModels: [
      { id: 'claude-opus-4-5-20251101', displayName: 'Claude Opus 4.5', mapsToClaudeModel: 'opus' },
      {
        id: 'claude-sonnet-4-5-20250929',
        displayName: 'Claude Sonnet 4.5',
        mapsToClaudeModel: 'sonnet',
      },
      {
        id: 'claude-haiku-4-5-20251101',
        displayName: 'Claude Haiku 4.5',
        mapsToClaudeModel: 'haiku',
      },
    ],
  },
  {
    name: 'OpenRouter',
    providerType: 'openrouter',
    baseUrl: 'https://openrouter.ai/api',
    defaultApiKeySource: 'inline',
    defaultModels: [
      {
        id: 'anthropic/claude-3.5-haiku',
        displayName: 'Claude 3.5 Haiku',
        mapsToClaudeModel: 'haiku',
      },
      {
        id: 'anthropic/claude-3.5-sonnet',
        displayName: 'Claude 3.5 Sonnet',
        mapsToClaudeModel: 'sonnet',
      },
      { id: 'anthropic/claude-3-opus', displayName: 'Claude 3 Opus', mapsToClaudeModel: 'opus' },
    ],
  },
  {
    name: 'z.AI GLM',
    providerType: 'glm',
    baseUrl: 'https://api.z.ai/api/anthropic',
    defaultApiKeySource: 'inline',
    defaultModels: [
      { id: 'glm-4.5-air', displayName: 'GLM 4.5 Air', mapsToClaudeModel: 'haiku' },
      { id: 'glm-4.7', displayName: 'GLM 4.7', mapsToClaudeModel: 'sonnet' },
      { id: 'glm-4.7', displayName: 'GLM 4.7', mapsToClaudeModel: 'opus' },
    ],
  },
  {
    name: 'MiniMax',
    providerType: 'minimax',
    baseUrl: 'https://api.minimax.io/anthropic',
    defaultApiKeySource: 'inline',
    defaultModels: [
      { id: 'MiniMax-M2.1', displayName: 'MiniMax M2.1', mapsToClaudeModel: 'haiku' },
      { id: 'MiniMax-M2.1', displayName: 'MiniMax M2.1', mapsToClaudeModel: 'sonnet' },
      { id: 'MiniMax-M2.1', displayName: 'MiniMax M2.1', mapsToClaudeModel: 'opus' },
    ],
  },
];
```

### How to Use Current System

**Step 1**: Go to Settings → Providers → Claude

**Step 2**: Click "Add Provider" button

**Step 3**: Choose from templates OR create custom:

**Example: z.ai GLM Configuration**:

```
Name: "z.ai GLM (Work Account)
Provider Type: GLM
Base URL: https://api.z.ai/api/anthropic
API Key Source: inline (enter your key)
API Key: 773c350c201f45a5873140416b3ee260.4880mqmwZ4KYxWM1
Timeout: 120000
Models:
  - ID: glm-4.7
    Display Name: GLM 4.7
    Maps To: sonnet, opus  # Can serve BOTH tiers!
  - ID: glm-4.5-air
    Display Name: GLM 4.5 Air
    Maps To: haiku
```

**Step 4**: When creating features, select model from dropdown:

- Models from your custom provider will appear alongside Claude models
- System automatically routes to your configured endpoint

---

## Current Authentication Methods

### Option 1: API Key (Inline) - **CURRENT DEFAULT**

```
Settings → API Keys → Anthropic
```

- User enters API key directly in UI
- Stored in `data/credentials.json`
- Used when `apiKeySource: 'inline'`

### Option 2: Environment Variable

```bash
# .env file
ANTHROPIC_API_KEY=sk-ant-...
```

- Used when `apiKeySource: 'env'`
- Loaded via dotenv
- Supports different keys for different environments

### Option 3: Credentials File

```
Settings → API Keys → Credentials File
```

- Stored in `data/credentials.json`
- Used when `apiKeySource: 'credentials'`
- Allows managing multiple provider keys

### Option 4: Claude Code CLI - **FOR AUTH ONLY**

```bash
claude auth login
```

- CLI authentication detected automatically
- Used by SDK when no API key provided
- **IMPORTANT**: Still uses Claude Agent SDK (NOT CLI as execution engine)

---

## What Needs To Be Added

Based on your request for **"another login option where a user can configure..."**, here's what's needed:

### Gap Analysis

**Current State**: ✅ Multi-endpoint configuration EXISTS
**Missing**: ❌ User-friendly provider selection UI during setup

### Recommended Enhancements

#### 1. **Setup Wizard Enhancement**

**Current**: Setup wizard only checks Claude Code CLI or API key

**Proposed**: Add provider configuration step in setup wizard:

```
Welcome → [NEW] Provider Configuration → API Key (if needed)
```

**Implementation**:

- Add step after "Welcome" in `apps/ui/src/components/views/setup-view/steps/`
- Create new component: `ProviderConfigurationStep.tsx`
- Allow choosing:
  - "Direct Anthropic API" (default)
  - "z.ai GLM" (cost-effective)
  - "MiniMax" (China region)
  - "OpenRouter" (300+ models)
  - "Custom endpoint"

#### 2. **Provider Selection in Feature Creation**

**Current**: Provider models mixed with Claude models in dropdown

**Proposed**: Group models by provider with visual separation:

```
Model Dropdown:
┌──────────────────────────────┐
│ Anthropic (Default)           │
│ ├─ Claude Opus 4.5             │
│ ├─ Claude Sonnet 4.5           │
│ └─ Claude Haiku 4.5            │
├──────────────────────────────┤
│ z.ai GLM (Cost-Effective)     │
│ ├─ GLM 4.7                     │
 │ └─ GLM 4.5 Air                │
├──────────────────────────────┤
│ MiniMax                        │
│ └─ MiniMax M2.1                │
└──────────────────────────────┘
```

**Implementation**:

- Modify model dropdown components to group by provider
- Add provider badges/icons
- Show cost per model (if available)

#### 3. **Quick Switch in Settings**

**Add**: Provider quick-switch dropdown in main UI

```
Header: [Current: Anthropic ▼]
↓
[Anthropic API]
[z.ai GLM]
[MiniMax]
[OpenRouter]
[+ Add Custom]
```

**Purpose**: Allow users to switch providers without going to settings

#### 4. **Provider-Specific Login UI**

**For providers with custom authentication** (not Anthropic):

```
Provider: z.ai GLM
┌────────────────────────────────┐
│ API Key: [______________]       │
│ Endpoint: https://api.z.ai/... │
│ [Test Connection]                │
└────────────────────────────────┘
```

**Implementation**:

- Custom login screen for non-standard providers
- Validation endpoint to test connectivity
- Store provider config in settings

---

## Implementation Plan

### Phase 1: Document Current System (COMPLETED)

- ✅ Analyzed provider configuration system
- ✅ Documented existing templates
- ✅ Identified UI components
- ✅ Created this analysis

### Phase 2: UI Enhancements (NEW)

**Task 2.1: Setup Wizard Provider Step**

```
File: apps/ui/src/components/views/setup-view/steps/provider-configuration-step.tsx

Features:
- Provider template selection
- API key input (if needed)
- Test connection button
- Skip option (use default Anthropic)
```

**Task 2.2: Model Dropdown Grouping**

```
Files to modify:
- apps/ui/src/components/model-selectors/*.tsx
- Add provider grouping
- Add provider icons/badges
```

**Task 2.3: Provider Quick-Switch**

```
File: apps/ui/src/components/header/provider-switcher.tsx

Features:
- Dropdown to switch active provider
- Visual indicator of current provider
- Quick add new provider button
```

### Phase 3: Backend Validation (NEW)

**Task 3.1: Provider Test Endpoint**

```typescript
// apps/server/src/routes/providers/test-connection.ts
POST /api/providers/test

Request: {
  baseUrl: string;
  apiKey?: string;
  providerType: string;
}

Response: {
  success: boolean;
  error?: string;
  latency?: number;
  modelList?: string[];
}
```

**Task 3.2: Provider Migration**

```
// Helper to migrate old settings to new provider system
// Automatically convert old environment variables to providers
```

---

## Code Locations Reference

### Backend Files

| Component           | File Path                                          |
| ------------------- | -------------------------------------------------- |
| Provider Interface  | `libs/types/src/settings.ts:165`                   |
| Provider Templates  | `libs/types/src/settings.ts:700+`                  |
| Provider Resolution | `apps/server/src/lib/settings-helpers.ts:620`      |
| Provider Execution  | `apps/server/src/providers/claude-provider.ts:189` |
| Settings Service    | `apps/server/src/services/settings-service.ts`     |

### Frontend Files

| Component             | File Path                                                                                           |
| --------------------- | --------------------------------------------------------------------------------------------------- |
| Provider Settings Tab | `apps/ui/src/components/views/settings-view/providers/claude-settings-tab.tsx`                      |
| API Profiles Section  | `apps/ui/src/components/views/settings-view/providers/claude-settings-tab/api-profiles-section.tsx` |
| Provider Toggle       | `apps/ui/src/components/views/settings-view/providers/provider-toggle.tsx`                          |
| Setup Wizard Steps    | `apps/server/src/routes/setup/routes/*.ts`                                                          |

### Documentation

| Document             | Path                                          |
| -------------------- | --------------------------------------------- |
| Provider System Docs | `docs/UNIFIED_API_KEY_PROFILES.md`            |
| Authentication Guide | `.architecture/integration/authentication.md` |

---

## Usage Examples

### Example 1: Configure z.ai GLM Provider

**Via UI**:

1. Settings → Providers → Claude
2. Click "Add Provider"
3. Select "z.AI GLM" template (or create custom)
4. Enter API key: `773c350c201f45a5873140416b3ee260.4880mqmwZ4KYxWM1`
5. Click "Save"

**Result**: GLM models appear in all model dropdowns throughout the app

### Example 2: Use Different Provider Per Feature

**Feature A** (Cost-sensitive):

```json
{
  "title": "Simple bug fix",
  "model": "glm-4.5-air" // Uses z.ai GLM (haiku tier)
}
```

**Feature B** (Quality-critical):

```json
{
  "title": "Complex architecture design",
  "model": "claude-opus-4-5" // Uses Anthropic Opus
}
```

### Example 3: Environment Variable Configuration

**File**: `.env` in Automaker root

```bash
# Default to z.ai for cost savings
ANTHROPIC_BASE_URL=https://api.z.ai/api/anthropic
ANTHROPIC_AUTH_TOKEN=773c350c201f45a5873140416b3ee260.4880mqmwZ4KYxWM1
ANTHROPIC_DEFAULT_HAIKU_MODEL=glm-4.5-air
ANTHROPIC_DEFAULT_SONNET_MODEL=glm-4.7
ANTHROPIC_DEFAULT_OPUS_MODEL=glm-4.7  # Same model for both Sonnet and Opus tiers
```

**Result**: All features use z.ai GLM by default (unless overridden)

---

## Recommendations

### Immediate Actions (What You Can Do NOW)

**1. Use Existing Provider System**

```
Settings → Providers → Claude → Add Provider
```

You can ALREADY:

- Add z.ai GLM provider
- Add MiniMax provider
- Add OpenRouter provider
- Add custom endpoints
- Switch between providers in features

**2. Configure Multiple API Keys**

```
Settings → API Keys
```

Store keys for:

- Anthropic (primary)
- z.ai GLM (alternative)
- MiniMax (backup)
- OpenRouter (flexibility)

**3. Test Your Configuration**

Create a simple feature with z.ai GLM:

```
Title: "Test z.ai connection"
Description: "Say hello"
Model: GLM 4.7
```

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          User Interface                                  │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────────────────────────┐ │
│  │ Feature     │  │ Model        │  │ Settings → Providers → Claude      │ │
│  │ Creation   │  │ Selection   │  │   → ApiProfilesSection              │ │
│  │ Dialog     │  │             │  │                                      │ │
│  └──────┬──────┘  └──────┬───────┘  └──────────────┬───────────────────┘ │
│         │                │                        │                   │
│         ▼                ▼                        ▼                   │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                   AgentService                                  │ │
│  │                                                                │ │
│  │  executeFeature()                                                 │ │
│    │                                                              │ │
│    ├─▶ getProviderByModelId(modelId)                               │ │
│    │                                                              │ │
│    └─▶ Returns: { provider, resolvedModel, credentials }              │ │
│       │                                                              │ │
│       ▼                                                              │ │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │                   ClaudeProvider                                │ │
│  │                                                                │ │
│  │  executeQuery()                                                 │ │
│    │                                                              │ │
│    ├─▶ buildEnv(providerConfig, credentials)                         │ │
│    │   - Sets ANTHROPIC_BASE_URL                                   │ │
│    │   - Sets ANTHROPIC_API_KEY or AUTH_TOKEN                        │ │
│    │   - Sets model mappings                                      │ │
│    │                                                              │ │
│    └─▶ query(prompt, { env: {...} })                                │ │
│       │                                                              │ │
│       ▼                                                              │ │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │                   Claude Agent SDK                               │ │
│  │                                                                │ │
│  │  Makes HTTP request to configured baseUrl                          │ │
│  │  - Anthropic: https://api.anthropic.com                        │ │
│  │  - z.ai GLM: https://api.z.ai/api/anthropic                      │ │
│  │  - MiniMax: https://api.minimax.io/anthropic                       │ │
│  │                                                                │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Key Insights

### 1. **System Already Exists**

The multi-endpoint provider system you want **IS ALREADY IMPLEMENTED**. You just need to use it via the Settings UI.

### 2. **No Major Development Needed**

To achieve your goal, you mainly need:

- **UI Polish**: Better grouping/visualization of providers
- **Documentation**: Explain how to use the existing system
- **User Education**: Show users the provider configuration option

### 3. **Core Architecture is Solid**

- Provider abstraction is well-designed
- API key resolution is flexible
- Model mapping system works correctly
- Claude Agent SDK integration is solid

### 4. **You Have Two Options**

**Option A**: Use existing system as-is (works NOW)

- ✅ Fully functional
- ✅ Supports all providers you mentioned
- ✅ Just need to configure via Settings UI

**Option B**: Enhance UI for better discoverability

- Add provider selection to setup wizard
- Group models by provider in dropdowns
- Add quick-switch provider selector
- More user-friendly for non-technical users

---

## Next Steps

### Immediate (Use Current System)

1. **Try It Out**:
   - Settings → Providers → Claude → Add Provider
   - Select "z.AI GLM" template
   - Enter your API key
   - Create test feature

2. **Configure Providers**:
   - Add your z.ai GLM provider
   - Add MiniMax (if you have China region access)
   - Add OpenRouter (for 300+ models)

### Future Enhancements (Optional)

If you want to improve the UX, I can help with:

1. **Setup Wizard Enhancement**
2. **Model Dropdown Grouping**
3. **Provider Quick-Switcher**
4. **Provider Testing Endpoint**
5. **Migration Utilities**

---

## Conclusion

**Your requested feature IS ALREADY IMPLEMENTED**. The provider configuration system supports:

- ✅ Multiple endpoints (Anthropic, z.ai, MiniMax, OpenRouter)
- ✅ Multiple API keys (stored in credentials.json)
- ✅ Per-feature provider selection
- ✅ UI for managing providers (Settings → Providers → Claude → API Profiles)

**What's Missing**: Better UX to make it more discoverable and user-friendly.

**Recommendation**: Try the current system first, then enhance based on user feedback.

---

## Appendix: File Reference

### Files to Review

**Backend**:

- `libs/types/src/settings.ts` - Provider type definitions
- `apps/server/src/providers/claude-provider.ts` - Provider execution
- `apps/server/src/lib/settings-helpers.ts` - Provider resolution
- `apps/server/src/services/settings-service.ts` - Settings storage

**Frontend**:

- `apps/ui/src/components/views/settings-view/providers/claude-settings-tab.tsx` - Main provider UI
- `apps/ui/src/components/views/settings-view/providers/claude-settings-tab/api-profiles-section.tsx` - Provider CRUD
- `apps/ui/src/store/app-store.ts` - Provider state management

**Documentation**:

- `docs/UNIFIED_API_KEY_PROFILES.md` - Provider system documentation
- `.architecture/integration/authentication.md` - Authentication details

---

**Analysis Method**: Code review, type analysis, documentation review, UI component inspection

**Confidence Level**: HIGH - Based on actual codebase analysis and documentation

**Status**: Ready for implementation or UX enhancements
