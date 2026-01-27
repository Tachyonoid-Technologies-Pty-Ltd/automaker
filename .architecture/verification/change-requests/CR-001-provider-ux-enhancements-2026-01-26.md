# Change Request: CR-001

## Metadata

| Attribute    | Value                                                         |
| ------------ | ------------------------------------------------------------- |
| Title        | Provider Configuration UX Enhancements                        |
| CR Number    | CR-001                                                        |
| Date         | 2026-01-26                                                    |
| Requested By | User (via Claude Code session)                                |
| Status       | **ACCEPTED** ✅                                               |
| Priority     | **Medium**                                                    |
| Handling     | Create New Increment (increment-02: provider-ux-enhancements) |

## Current State

Automaker has a fully functional provider configuration system that supports multiple AI backend endpoints:

- Direct Anthropic API
- z.ai GLM (cost-effective alternative)
- MiniMax (China region provider)
- OpenRouter (300+ models)
- Custom endpoints

**Current User Flow**:

1. Navigate to Settings → Providers → Claude
2. Click "Add Provider"
3. Select template or create custom provider
4. Configure API key and endpoint
5. Save provider
6. Provider models appear in all model dropdowns

**Problem Identified**: The provider configuration system exists but is **not discoverable** for most users:

- Buried in Settings UI
- No setup wizard integration
- Models from different providers mixed together in dropdowns
- No visual indication of which provider a model belongs to
- No quick-switch mechanism for changing providers

## Requested Change

Implement **UX enhancements** to make provider configuration more discoverable and user-friendly:

### Enhancement 1: Setup Wizard Provider Configuration

**Add provider configuration step to initial setup wizard**

```
Current: Welcome → API Key (if needed) → Ready
Proposed: Welcome → [NEW] Provider Selection → API Key (if needed) → Ready
```

**User Flow**:

1. User sees provider selection options during setup
2. Choose from:
   - "Direct Anthropic API" (default)
   - "z.ai GLM" (cost-effective)
   - "MiniMax" (China region)
   - "OpenRouter" (flexible)
   - "Custom endpoint"
3. Enter API key if needed
4. Test connection
5. Complete setup with provider configured

### Enhancement 2: Model Dropdown Grouping

**Group models by provider with visual separation**

**Current**:

```
Model Dropdown:
- Claude Opus 4.5
- Claude Sonnet 4.5
- GLM 4.7
- MiniMax M2.1
- Claude Haiku 4.5
```

**Proposed**:

```
Model Dropdown:
┌─ Anthropic (Default) ───────────────────┐
│ ├─ Claude Opus 4.5        (Opus tier)   │
│ ├─ Claude Sonnet 4.5      (Sonnet tier) │
│ └─ Claude Haiku 4.5       (Haiku tier)  │
├─ z.ai GLM (Cost-Effective) ──────────────┤
│ ├─ GLM 4.7                 (Sonnet tier) │
│ ├─ GLM 4.7                 (Opus tier)   │
│ └─ GLM 4.5 Air             (Haiku tier)  │
├─ MiniMax ────────────────────────────────┤
│ └─ MiniMax M2.1            (All tiers)   │
└─ OpenRouter ─────────────────────────────┘
  └─ 300+ models...
```

**Implementation**:

- Group models by provider in dropdown components
- Add provider badges/icons
- Show cost tier per model (if available)
- Maintain backward compatibility with existing model selection

### Enhancement 3: Provider Quick-Switcher

**Add dropdown in main UI header for quick provider switching**

```
Header: [Current: Anthropic ▼]
         ↓
[Anthropic API]
[z.ai GLM]
[MiniMax]
[OpenRouter]
[+ Add Custom Provider]
```

**Purpose**: Allow users to switch active provider without navigating to Settings

**Features**:

- Visual indicator of current provider
- Quick switch between configured providers
- Direct link to provider settings
- "Add Provider" action

### Enhancement 4: Provider-Specific Login UI

**Custom login screens for non-Anthropic providers**

**Current**: Generic API key input

**Proposed**: Provider-tailored configuration UI

```
┌─ Configure z.ai GLM Provider ─────────────┐
│                                            │
│  API Endpoint:                             │
│  [https://api.z.ai/api/anthropic    ]     │
│                                            │
│  API Key:                                  │
│  [•••••••••••••••••••••••••••••]           │
│                                            │
│  Model Mappings:                           │
│  Haiku Tier:  [glm-4.5-air        ▼]      │
│  Sonnet Tier: [glm-4.7             ▼]      │
│  Opus Tier:   [glm-4.7             ▼]      │
│                                            │
│  Advanced: ☑ Disable nonessential traffic │
│           Timeout: [3000000        ] ms    │
│                                            │
│  [Test Connection]  [Cancel]  [Save]       │
└────────────────────────────────────────────┘
```

**Key Point**: Each provider model can map to **multiple Claude tiers**. For example:

- GLM 4.7 can serve as **both** Sonnet and Opus tier
- GLM 4.5 Air serves as Haiku tier
- This allows cost optimization (use GLM 4.7 for Opus-tier tasks at lower cost)

## Justification

### Business Value

1. **Improved Discoverability**: Users will find provider configuration during setup, not buried in settings
2. **Cost Savings**: z.ai GLM is more cost-effective than Anthropic; making it discoverable saves users money
3. **User Experience**: Better visual organization reduces confusion about model sources
4. **Competitive Advantage**: Alternative providers are a key differentiator; should be prominent

### User Impact

- **New Users**: Will discover alternative providers immediately during setup
- **Existing Users**: Can switch providers more easily via quick-switcher
- **Cost-Conscious Users**: Clear visibility into provider options enables cost optimization

### Technical Impact

- **Low Risk**: UI changes only; backend provider system already stable
- **No Breaking Changes**: All changes are additive to existing functionality
- **Backward Compatible**: Existing configurations continue to work

## Impact Assessment

### Scope Impact

- **Type**: Feature Enhancement
- **Scope**: Moderate (4 independent UI improvements)
- **Integration**: Fits existing architecture; no backend changes required

### Design Impact

- **Architecture**: No changes required
- **Data Model**: No schema changes (provider system already exists)
- **API**: May need new endpoint for "Test Connection" (Enhancement 4)

### Schedule Impact

- **Estimated Effort**: 2-3 days development + 1 day testing
- **Dependencies**: None (can start immediately)
- **Risk**: Low (UI-only changes, isolated impact)

### Implementation Phasing

**Phase 1** (1 day): Setup Wizard Integration

- Enhancement #1: Provider configuration in setup wizard

**Phase 2** (1 day): Model Dropdown Improvements

- Enhancement #2: Group models by provider

**Phase 3** (1 day): Quick-Switcher

- Enhancement #3: Header provider switcher

**Phase 4** (1 day): Provider Login UI

- Enhancement #4: Provider-specific configuration screens
- Optional: Test connection endpoint

## Recommended Handling

**Assessment**: **Moderate Impact** - Separate feature enhancement

**Recommendation**: **Create New Increment**

**Rationale**:

- This is a new feature (UX enhancements), not a documentation update
- Current increment (documentation-adoption) is nearly complete
- This work should be tracked separately with its own scope, progress, and gate checks
- Can be implemented independently of documentation work

**Alternative**: **Add to Backlog** if team wants to prioritize documentation completion first

## Alternatives Considered

### Alternative 1: Add to Current Increment

**Rejected**: Current increment is documentation-only; this is code implementation

### Alternative 2: Defer Indefinitely

**Rejected**: Provider discoverability is a known pain point; should be addressed soon

### Alternative 3: Split into Multiple CRs

**Possible**: Could create 4 separate CRs (one per enhancement) but keeping them together allows cohesive implementation

## Acceptance Criteria

### Must Have (P1)

- [ ] Provider configuration added to setup wizard
- [ ] Model dropdowns show provider grouping
- [ ] Provider quick-switcher in header
- [ ] Provider-specific login UI implemented

### Should Have (P2)

- [ ] Test connection endpoint for provider validation
- [ ] Cost indicators on models (if available)
- [ ] Provider badges/icons throughout UI

### Could Have (P3)

- [ ] Provider usage statistics
- [ ] Cost comparison chart
- [ ] Automatic provider recommendation based on usage patterns

## Risks and Mitigations

| Risk                         | Impact | Mitigation                                           |
| ---------------------------- | ------ | ---------------------------------------------------- |
| UI complexity increases      | Medium | Keep enhancements optional; maintain simple defaults |
| Provider selection confusion | Medium | Clear descriptions, tooltips, help text              |
| Breaking existing workflows  | Low    | Backward compatible; additive changes only           |

## Related Documentation

- Analysis: `PROVIDER_CONFIGURATION_ANALYSIS.md` (created in previous session)
- Provider System Docs: `docs/UNIFIED_API_KEY_PROFILES.md`
- Backend Code: `apps/server/src/providers/claude-provider.ts`
- Frontend Code: `apps/ui/src/components/views/settings-view/providers/claude-settings-tab/`

## Decision Required

**Options**:

1. **Accept** - Create new increment for provider UX enhancements
2. **Defer** - Add to backlog for future consideration
3. **Reject** - Close CR with rationale
4. **Investigate** - Need more information before deciding

**Waiting for user decision.**
