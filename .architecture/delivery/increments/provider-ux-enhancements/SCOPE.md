# Scope: Provider UX Enhancements

**Increment**: increment-02
**Type**: Feature Enhancement
**Tier**: Medium
**Created**: 2026-01-26
**Status**: SCOPE

**Related CR**: CR-001 (Accepted)

---

## User Story

**As a** new or existing Automaker user,
**I want** to easily discover and configure alternative AI providers during setup and throughout the application,
**So that** I can optimize costs and choose the best provider for my needs without digging through settings.

## Business Value

1. **Cost Savings**: z.ai GLM is more cost-effective than Anthropic; discoverability enables user savings
2. **Improved UX**: Better visual organization reduces confusion about model sources
3. **Competitive Advantage**: Alternative providers are a key differentiator; should be prominent
4. **User Empowerment**: Users can make informed decisions about provider selection

## Acceptance Criteria

### Enhancement 1: Setup Wizard Provider Configuration

**Given** a new user launching Automaker for the first time,
**When** they reach the setup wizard,
**Then** they should see a provider selection step with:

- [ ] Visual provider cards (Anthropic, z.ai GLM, MiniMax, OpenRouter, Custom)
- [ ] Provider descriptions and cost indicators
- [ ] API key input per provider
- [ ] Test connection button
- [ ] Clear visual indication of selected provider

**And** after completing setup:

- [ ] Selected provider is configured and ready to use
- [ ] Provider models appear in all model dropdowns

### Enhancement 2: Model Dropdown Grouping

**Given** a user viewing a model dropdown (Feature settings, Quick Actions, etc.),
**When** they open the dropdown,
**Then** they should see:

- [ ] Models grouped by provider
- [ ] Visual separator between providers
- [ ] Provider name/label for each group
- [ ] Model tier indicators (Haiku/Sonnet/Opus)
- [ ] Note: Same model can appear in multiple tiers (e.g., GLM 4.7 for both Sonnet and Opus)

**And** when a model is selected:

- [ ] The selection persists correctly
- [ ] Backend receives the correct provider configuration

### Enhancement 3: Provider Quick-Switcher

**Given** a user with multiple providers configured,
**When** they view the main application header,
**Then** they should see:

- [ ] Provider dropdown indicator showing current provider
- [ ] Clicking opens provider switcher menu
- [ ] List of all configured providers
- [ ] "Add Provider" action linking to settings
- [ ] Visual indication of currently active provider

**And** when switching providers:

- [ ] All subsequent operations use the new provider
- [ ] Provider preference is persisted to settings

### Enhancement 4: Provider-Specific Login UI

**Given** a user adding a new provider via Settings,
**When** they select a provider template (z.ai GLM, MiniMax, OpenRouter, Custom),
**Then** they should see:

- [ ] Provider-tailored configuration form
- [ ] Pre-filled endpoint URL (editable for custom)
- [ ] Model tier mapping dropdowns (Haiku → model, Sonnet → model, Opus → model)
- [ ] API key input with visibility toggle
- [ ] Advanced settings (timeout, disable nonessential traffic)
- [ ] Test connection button
- [ ] Clear save/cancel actions

**And** after saving:

- [ ] Provider is added to configured providers
- [ ] Models from provider appear in all model dropdowns
- [ ] Provider is selectable in quick-switcher

## Scope Boundaries

### In Scope ✅

1. **Setup Wizard Enhancement**
   - New provider selection step in wizard
   - Provider card UI components
   - API key input and validation
   - Test connection functionality

2. **Model Dropdown Components**
   - Reusable dropdown component with provider grouping
   - Update all existing model dropdowns to use new component
   - Provider badges and tier labels
   - Maintain backward compatibility

3. **Header Quick-Switcher**
   - Provider dropdown in main header
   - Provider switch state management
   - Provider selection persistence

4. **Provider Configuration UI**
   - Provider-specific configuration screens
   - Model tier mapping dropdowns
   - Advanced settings form
   - Test connection endpoint (if needed)

### Out of Scope ❌

1. **Backend Provider System** - Already implemented and working
2. **New Provider Templates** - Use existing templates (Anthropic, z.ai, MiniMax, OpenRouter)
3. **Provider Usage Analytics** - Future enhancement
4. **Cost Comparison Charts** - Future enhancement
5. **Automatic Provider Recommendation** - Future enhancement
6. **Provider-Specific Features** - Each provider maps to Claude model tiers only

## Dependencies

### Internal Dependencies

- ✅ **Provider System** (`libs/types/src/provider.ts`, `apps/server/src/providers/`) - Already implemented
- ✅ **Settings System** (`data/settings.json`) - Already implemented
- ✅ **Provider Templates** (`libs/types/src/settings.ts`) - Already implemented

### External Dependencies

- None (all dependencies are internal)

## Technical Considerations

### Provider Model Mapping

**Important**: Provider models can map to **multiple Claude tiers**:

```
z.ai GLM Example:
├─ Haiku Tier  → glm-4.5-air
├─ Sonnet Tier → glm-4.7
└─ Opus Tier   → glm-4.7  (same model as Sonnet!)
```

This allows cost optimization where a single model can serve multiple tiers.

### UI Components Required

1. **ProviderCard** - Setup wizard provider selection
2. **GroupedModelDropdown** - Model dropdown with provider grouping
3. **ProviderQuickSwitcher** - Header provider switcher
4. **ProviderConfigForm** - Provider-specific configuration
5. **TestConnectionButton** - Connection validation

### State Management

- Use existing Zustand stores
- Add provider-specific state to app-store.ts
- Persist provider selection to settings.json

## Success Metrics

- [ ] Setup wizard conversion rate (users completing setup with provider)
- [ ] Provider switch usage (frequency of provider changes)
- [ ] Support ticket reduction (provider configuration issues)
- [ ] User feedback score (satisfaction with provider UX)

## Out of Scope

**Explicitly NOT in this increment**:

- Provider usage analytics and statistics
- Cost optimization recommendations
- Automatic provider selection based on task type
- New provider templates beyond existing ones
- Provider-specific model features (beyond Claude tier mapping)

## References

- Change Request: CR-001
- Analysis: `PROVIDER_CONFIGURATION_ANALYSIS.md`
- Provider System: `libs/types/src/provider.ts`
- Current Settings UI: `apps/ui/src/components/views/settings-view/providers/claude-settings-tab/api-profiles-section.tsx`
- Provider Types: `libs/types/src/settings.ts`
