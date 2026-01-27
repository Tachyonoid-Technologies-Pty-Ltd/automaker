# Provider UX Enhancements - Design Document

**Increment**: increment-02
**Phase**: DESIGN
**Date**: 2026-01-26

---

## Executive Summary

This document outlines the design for 4 UX enhancements to improve discoverability of AI provider configuration in Automaker. The enhancements follow existing Automaker UI/UX patterns and components.

## Existing UI/UX Patterns Analysis

### Design System

**Component Library**:

- Radix UI primitives (Dialog, Select, Switch, DropdownMenu, etc.)
- shadcn/ui components (Button, Input, Label, Badge, Card, etc.)
- Lucide React icons
- Tailwind CSS v4.1.18

**Visual Language**:

- Border radius: `rounded-2xl` for cards, `rounded-lg` for nested elements
- Gradient backgrounds: `bg-linear-to-br from-card/90 via-card/70 to-card/80`
- Border styling: `border border-border/50`
- Backdrop blur: `backdrop-blur-xl`
- Subtle shadows: `shadow-sm shadow-black/5`

**Provider Colors**:

```typescript
const PROVIDER_TYPE_COLORS = {
  anthropic: 'bg-brand-500/20 text-brand-500',
  glm: 'bg-emerald-500/20 text-emerald-500',
  minimax: 'bg-purple-500/20 text-purple-500',
  openrouter: 'bg-amber-500/20 text-amber-500',
  custom: 'bg-zinc-500/20 text-zinc-400',
};
```

**State Management**:

- Zustand stores: `useAppStore()`, `useSetupStore()`
- Provider state: `claudeCompatibleProviders` with CRUD operations

### Model Selector Pattern

Current implementation in `apps/ui/src/components/views/board-view/shared/model-selector.tsx`:

- Provider tabs at top (Claude, Cursor CLI, Codex CLI)
- Model buttons below each provider tab
- Selected state: `bg-primary text-primary-foreground border-primary`
- Unselected state: `bg-background hover:bg-accent border-border`

---

## Enhancement Designs

### Enhancement 1: Setup Wizard Provider Configuration

**Goal**: Add provider selection step to initial setup wizard

#### UI Layout

```
┌─────────────────────────────────────────────────────────────┐
│  Step 2 of 3: Choose Your AI Provider                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Select a provider to use with Automaker. You can add       │
│  more providers later in Settings.                           │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                 │
│  │   [Anthropic]    │  │   [z.ai GLM]     │                 │
│  │                  │  │                  │                 │
│  │  Official Claude │  │  Cost-Effective  │                 │
│  │  API             │  │  Alternative     │                 │
│  │                  │  │                  │                 │
│  │  Recommended     │  │  Save up to 80%  │                 │
│  └──────────────────┘  └──────────────────┘                 │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                 │
│  │   [MiniMax]      │  │  [OpenRouter]    │                 │
│  │                  │  │                  │                 │
│  │  China Region    │  │  300+ Models     │                 │
│  │  Optimized       │  │  Flexible        │                 │
│  └──────────────────┘  └──────────────────┘                 │
│                                                              │
│  [Custom Endpoint]                                           │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  [Back]                              [Continue]              │
└─────────────────────────────────────────────────────────────┘
```

#### Component Specification

**File**: `apps/ui/src/components/setup-wizard/provider-selection-step.tsx`

```typescript
interface ProviderSelectionStepProps {
  selectedProvider: string | null;
  onProviderSelect: (providerTemplateId: string) => void;
  onNext: () => void;
  onBack: () => void;
}
```

**ProviderCard Component**:

- Uses existing card style from `api-profiles-section.tsx`
- Height: ~140px
- Provider icon at top (from existing `provider-icon.tsx`)
- Provider name and description
- Highlight/benefit text (e.g., "Save up to 80%")
- Selected state: Border color change + checkmark icon
- Hover state: Slight elevation + border color change

**API Key Input (After Selection)**:

```typescript
// When provider selected, expand to show API key input
┌─────────────────────────────────────────────────────────────┐
│  Configure z.ai GLM Provider                                  │
│                                                              │
│  API Endpoint: https://api.z.ai/api/anthropic                │
│                                                              │
│  API Key: [••••••••••••••••••••••] [👁]                       │
│                                                              │
│  [Get API Key]                                               │
│                                                              │
│  Model Mappings (pre-configured):                            │
│  ✓ Haiku Tier  → glm-4.5-air                                 │
│  ✓ Sonnet Tier → glm-4.7                                     │
│  ✓ Opus Tier   → glm-4.7                                     │
│                                                              │
│  [Test Connection]              [Cancel]  [Continue]         │
└─────────────────────────────────────────────────────────────┘
```

**Test Connection Button**:

- Shows spinner during validation
- Success: Green checkmark + "Connected!"
- Failure: Red X + error message

---

### Enhancement 2: Model Dropdown Grouping

**Goal**: Group models by provider with tier labels in all model dropdowns

#### Current State

Models are shown in flat lists by provider tab:

- Provider tab buttons (Claude, Cursor CLI, Codex CLI)
- Models shown below selected provider

#### Proposed Enhancement

Add provider badges and tier indicators to models from `claudeCompatibleProviders`:

**Visual Design**:

```typescript
// Example: Claude provider model
┌────────────────────────────────────────────────────────────┐
│ [Anthropic]                                                 │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │  Claude Opus 4.5 │  │  Claude Sonnet    │                │
│  │  (Premium)       │  │  (Balanced)       │                │
│  └──────────────────┘  └──────────────────┘                │
│                                                              │
│  ┌──────────────────┐                                        │
│  │  Claude Haiku    │                                        │
│  │  (Speed)         │                                        │
│  └──────────────────┘                                        │
└────────────────────────────────────────────────────────────┘

// Example: z.ai GLM provider models
┌────────────────────────────────────────────────────────────┐
│ [z.ai GLM]                                                  │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │  GLM 4.7         │  │  GLM 4.7         │                │
│  │  (Opus tier)     │  │  (Sonnet tier)   │                │
│  └──────────────────┘  └──────────────────┘                │
│                                                              │
│  ┌──────────────────┐                                        │
│  │  GLM 4.5 Air     │                                        │
│  │  (Haiku tier)    │                                        │
│  └──────────────────┘                                        │
└────────────────────────────────────────────────────────────┘
```

**Key Changes**:

1. **Provider Header**: Show provider badge above model group
2. **Tier Badges**: Show tier (Haiku/Sonnet/Opus) on each model
3. **Duplicate Models**: Allow same model ID to appear multiple times with different tier badges
4. **Provider Icon**: Show provider icon next to provider name

#### Implementation

**File**: `apps/ui/src/components/shared/grouped-model-dropdown.tsx`

```typescript
interface GroupedModelDropdownProps {
  selectedModel: string;
  onModelSelect: (modelId: string) => void;
  providers: ClaudeCompatibleProvider[];
  testIdPrefix?: string;
}

// Groups models by provider, then by tier
const modelGroups = providers
  .filter((p) => p.enabled !== false)
  .map((provider) => ({
    provider,
    models: provider.models || [],
  }));
```

**Component Structure**:

- Collapsible provider groups (default: expanded)
- Provider header with icon + name + model count
- Model buttons with tier badges
- Selected state consistency with existing model selector

---

### Enhancement 3: Provider Quick-Switcher

**Goal**: Add dropdown in main header for quick provider switching

#### UI Placement

**Location**: Main application header, next to project switcher

```
┌──────────────────────────────────────────────────────────────┐
│  [Automaker Logo]  [Project Switcher ▼]  [Provider ▼]  [...] │
└──────────────────────────────────────────────────────────────┘
```

#### Visual Design

**Closed State**:

```
┌────────────────────────────┐
│  🧠 Anthropic        ▼     │
└────────────────────────────┘
```

**Open State** (Dropdown):

```
┌────────────────────────────────┐
│  Current AI Provider           │
│                                │
│  ● Anthropic (Default)         │
│  ○ z.ai GLM                    │
│  ○ MiniMax                     │
│  ○ OpenRouter                  │
│                                │
│  ─────────────────────────     │
│  + Add Provider                │
│  ⚙ Provider Settings          │
└────────────────────────────────┘
```

**Component Specification**:

**File**: `apps/ui/src/components/layout/header/provider-switcher.tsx`

```typescript
interface ProviderSwitcherProps {
  currentProvider: string | null;
  providers: ClaudeCompatibleProvider[];
  onProviderChange: (providerId: string) => void;
  onOpenSettings: () => void;
  onAddProvider: () => void;
}
```

**Features**:

- Shows provider icon + name in header
- Dropdown with all enabled providers
- Checkmark (●) for active provider
- Radio button (○) for inactive providers
- "Add Provider" links to Settings → Providers
- "Provider Settings" links to Settings → Providers
- Uses existing `DropdownMenu` component

**Active Provider State**:

- Store selected provider in `useAppStore()`
- Default: First enabled provider or Anthropic
- Persists to `data/settings.json`

---

### Enhancement 4: Provider-Specific Login UI

**Goal**: Create provider-tailored configuration screens (refinement of existing)

#### Current State

The existing `api-profiles-section.tsx` already has provider-specific configuration:

- Fixed settings for GLM/MiniMax
- Model mapping collapsible section
- Template-based provider creation

#### Proposed Enhancements

**Refinement**: Add provider-branded visual elements and improve discoverability

**Visual Enhancements**:

1. **Provider Branding in Dialog Header**:

```
┌──────────────────────────────────────────────────────────────┐
│  Configure z.ai GLM Provider                    [z.ai logo]   │
│                                                              │
│  Cost-effective alternative to Anthropic Claude              │
│  Save up to 80% on AI costs                                  │
├──────────────────────────────────────────────────────────────┤
```

2. **Model Tier Mapping Dropdowns** (refinement):

```
┌──────────────────────────────────────────────────────────────┐
│  Model Mappings                                              │
│                                                              │
│  Haiku Tier:  [glm-4.5-air            ▼]                     │
│  Sonnet Tier: [glm-4.7                ▼]                     │
│  Opus Tier:   [glm-4.7                ▼]                     │
│                                                              │
│  ℹ️  The same model can serve multiple tiers for cost       │
│     optimization.                                            │
└──────────────────────────────────────────────────────────────┘
```

3. **Test Connection Endpoint** (if needed):

```typescript
// POST /api/providers/test-connection
interface TestConnectionRequest {
  baseUrl: string;
  apiKey: string;
  providerType: ClaudeCompatibleProviderType;
}

interface TestConnectionResponse {
  success: boolean;
  error?: string;
  models?: string[]; // Available models from provider
}
```

**UI States**:

- Idle: "Test Connection" button (outline)
- Testing: Spinner + "Testing..." text
- Success: Green checkmark + "Connected! Available models: 3"
- Failure: Red X + error message + "Retry" button

---

## Component Architecture

### New Components

```
apps/ui/src/components/
├── setup-wizard/
│   └── provider-selection-step.tsx         [NEW]
├── shared/
│   └── grouped-model-dropdown.tsx          [NEW]
├── layout/
│   └── header/
│       └── provider-switcher.tsx           [NEW]
└── views/
    └── settings-view/
        └── providers/
            └── claude-settings-tab/
                ├── api-profiles-section.tsx [MODIFY]
                └── provider-config-dialog.tsx [REFACTOR from existing]
```

### Modified Components

1. **`api-profiles-section.tsx`**: Add provider branding to dialogs
2. **`model-selector.tsx`**: Integrate grouped provider models
3. **Header component**: Add provider switcher

### State Management

**New Store Properties** (if needed):

```typescript
// apps/ui/src/store/app-store.ts
interface AppStore {
  // Active provider for quick-switcher
  activeProviderId: string | null;
  setActiveProviderId: (id: string | null) => void;

  // Existing
  claudeCompatibleProviders: ClaudeCompatibleProvider[];
  addClaudeCompatibleProvider: (provider: ClaudeCompatibleProvider) => void;
  // ... other CRUD operations
}
```

---

## Implementation Phases

### Phase 1: Setup Wizard Integration (1 day)

**Tasks**:

1. Create `provider-selection-step.tsx`
2. Create `provider-card.tsx` for provider selection cards
3. Implement API key input with visibility toggle
4. Implement test connection functionality
5. Update wizard flow to include provider step
6. Write tests

**Files**:

- `apps/ui/src/components/setup-wizard/provider-selection-step.tsx` [NEW]
- `apps/ui/src/components/setup-wizard/provider-card.tsx` [NEW]
- `apps/ui/src/components/setup-wizard/api-key-input.tsx` [NEW]
- `apps/ui/src/components/setup-wizard/test-connection-button.tsx` [NEW]

### Phase 2: Model Dropdown Grouping (1 day)

**Tasks**:

1. Create `grouped-model-dropdown.tsx`
2. Implement provider grouping logic
3. Add tier badges/labels
4. Update `model-selector.tsx` to use grouped dropdown
5. Ensure backward compatibility
6. Write tests

**Files**:

- `apps/ui/src/components/shared/grouped-model-dropdown.tsx` [NEW]
- `apps/ui/src/components/views/board-view/shared/model-selector.tsx` [MODIFY]
- `apps/ui/src/components/views/agent-view/shared/agent-model-selector.tsx` [MODIFY]
- `apps/ui/src/components/views/settings-view/model-defaults/phase-model-selector.tsx` [MODIFY]

### Phase 3: Provider Quick-Switcher (1 day)

**Tasks**:

1. Create `provider-switcher.tsx`
2. Add to main application header
3. Implement provider switch state
4. Persist provider selection
5. Write tests

**Files**:

- `apps/ui/src/components/layout/header/provider-switcher.tsx` [NEW]
- `apps/ui/src/components/layout/header/index.ts` [MODIFY]
- `apps/ui/src/store/app-store.ts` [MODIFY - add activeProviderId]

### Phase 4: Provider Configuration UI Refinement (1 day)

**Tasks**:

1. Refactor dialog from `api-profiles-section.tsx` to separate component
2. Add provider branding to dialog headers
3. Implement model tier mapping dropdowns (refine existing)
4. Create test connection endpoint (if needed)
5. Update settings UI
6. Write tests

**Files**:

- `apps/ui/src/components/views/settings-view/providers/claude-settings-tab/provider-config-dialog.tsx` [NEW - extracted]
- `apps/ui/src/components/views/settings-view/providers/claude-settings-tab/api-profiles-section.tsx` [MODIFY]
- `apps/server/src/routes/providers.ts` [MODIFY - add test endpoint if needed]

---

## Design Specifications

### Color Tokens (Tailwind)

```css
/* Provider-specific colors (existing) */
.provider-anthropic {
  @apply bg-brand-500/20 text-brand-500;
}
.provider-glm {
  @apply bg-emerald-500/20 text-emerald-500;
}
.provider-minimax {
  @apply bg-purple-500/20 text-purple-500;
}
.provider-openrouter {
  @apply bg-amber-500/20 text-amber-500;
}
.provider-custom {
  @apply bg-zinc-500/20 text-zinc-400;
}

/* Tier badges */
.tier-haiku {
  @apply bg-sky-500/20 text-sky-500;
}
.tier-sonnet {
  @apply bg-violet-500/20 text-violet-500;
}
.tier-opus {
  @apply bg-rose-500/20 text-rose-500;
}
```

### Typography

```css
/* Provider card headers */
.provider-name {
  @apply text-lg font-semibold text-foreground;
}
.provider-description {
  @apply text-sm text-muted-foreground;
}

/* Tier badges */
.tier-badge {
  @apply text-[10px] px-1.5 py-0.5 rounded-full border;
}
```

### Spacing

```css
/* Provider card spacing */
.provider-card {
  @apply p-4;
}
.provider-card-grid {
  @apply grid grid-cols-2 gap-3;
}

/* Model button spacing */
.model-button {
  @apply px-3 py-2;
}
.model-button-group {
  @apply flex gap-2 flex-wrap;
}
```

---

## Accessibility Considerations

1. **Keyboard Navigation**:
   - Tab order: Provider cards → API key input → Test button → Continue button
   - Arrow keys for provider selection
   - Enter/Space to select

2. **Screen Reader Support**:
   - Provider cards: `role="button" aria-label="Provider name, description"`
   - Selected state: `aria-pressed="true"`
   - Model dropdowns: `role="listbox"` with `aria-activedescendant`

3. **Focus Indicators**:
   - Use existing `ring-offset` utilities
   - Maintain consistency with existing focus states

4. **Color Contrast**:
   - All tier badges meet WCAG AA standards
   - Provider card borders visible in all themes

---

## Responsive Design

### Breakpoints

- **sm (< 640px)**: Provider cards stack vertically, 1 column
- **md (≥ 768px)**: Provider cards 2 columns
- **lg (≥ 1024px)**: Provider cards 2 columns, wider spacing

### Mobile Adaptations

1. **Setup Wizard**:
   - Full-screen dialog on mobile
   - Provider cards: 1 column, stacked
   - Swipe between steps

2. **Model Dropdown**:
   - Full-width on mobile
   - Provider groups: Always expanded
   - Larger touch targets (44px min)

3. **Provider Switcher**:
   - Icon-only on small screens
   - Full label on larger screens
   - Bottom sheet on mobile (optional)

---

## Testing Strategy

### Unit Tests

```typescript
// ProviderSelectionStep
describe('ProviderSelectionStep', () => {
  it('renders all provider templates');
  it('highlights selected provider');
  it('calls onProviderSelect when provider clicked');
  it('shows API key input after provider selection');
  it('validates API key before allowing continue');
});

// GroupedModelDropdown
describe('GroupedModelDropdown', () => {
  it('groups models by provider');
  it('shows tier badges on models');
  it('handles duplicate models with different tiers');
  it('selects correct model when clicked');
});

// ProviderSwitcher
describe('ProviderSwitcher', () => {
  it('displays current provider');
  it('opens dropdown on click');
  it('switches provider when item clicked');
  it('persists provider selection');
});
```

### Integration Tests

```typescript
// Setup Wizard flow
describe('Setup Wizard Provider Flow', () => {
  it('completes provider setup and saves to settings');
  it('shows error on invalid API key');
  it('allows skipping provider setup');
});

// Model selection
describe('Model Selection with Providers', () => {
  it('shows models from all enabled providers');
  it('filters models by provider when provider tab selected');
  it('saves model selection to feature settings');
});
```

### E2E Tests (Playwright)

```typescript
test('setup wizard provider configuration', async ({ page }) => {
  await page.goto('/');
  await page.click('[data-testid="start-setup"]');
  await page.click('[data-testid="provider-card-glm"]');
  await page.fill('[data-testid="api-key-input"]', 'test-key');
  await page.click('[data-testid="test-connection"]');
  await expect(page.locator('[data-testid="connection-success"]')).toBeVisible();
  await page.click('[data-testid="continue-button"]');
});

test('provider quick-switcher', async ({ page }) => {
  await page.goto('/board');
  await page.click('[data-testid="provider-switcher"]');
  await page.click('[data-testid="provider-option-glm"]');
  // Verify models from GLM provider appear
  await expect(page.locator('[data-testid="model-glm-4.7"]')).toBeVisible();
});
```

---

## Migration Path

### Backward Compatibility

1. **Existing Model Selections**:
   - No changes to stored model IDs
   - All existing selections continue to work
   - Provider detection via model prefix (if present)

2. **Provider Configurations**:
   - Existing `claudeCompatibleProviders` array unchanged
   - No migration needed for `data/settings.json`

3. **Gradual Rollout**:
   - Feature flags for each enhancement
   - Can enable/disable independently
   - Default: Setup wizard enabled, others opt-in

### Feature Flags (Optional)

```typescript
// apps/ui/src/store/feature-flags.ts
interface FeatureFlags {
  setupWizardProviderSelection: boolean; // Default: true
  groupedModelDropdown: boolean; // Default: false (toggle to enable)
  providerQuickSwitcher: boolean; // Default: false (toggle to enable)
  providerTestConnection: boolean; // Default: true
}
```

---

## Open Questions

1. **Test Connection Endpoint**: Should we implement backend validation or rely on frontend only?
   - **Recommendation**: Implement backend endpoint for security and better error messages

2. **Provider Switcher Scope**: Should provider switcher change default provider or per-feature provider?
   - **Recommendation**: Per-feature provider (matches current pattern of model selection per feature)

3. **Setup Wizard Mandatory**: Is provider configuration mandatory in setup wizard?
   - **Recommendation**: Optional, with Anthropic as default if skipped

4. **Model ID Collision**: How to handle same model ID from different providers?
   - **Recommendation**: Use provider prefix (e.g., "glm:glm-4.7" for provider disambiguation in storage, display without prefix)

---

## References

- Existing provider UI: `apps/ui/src/components/views/settings-view/providers/claude-settings-tab/api-profiles-section.tsx`
- Model selector: `apps/ui/src/components/views/board-view/shared/model-selector.tsx`
- Provider types: `libs/types/src/provider.ts`
- Provider templates: `libs/types/src/settings.ts`
- App store: `apps/ui/src/store/app-store.ts`
