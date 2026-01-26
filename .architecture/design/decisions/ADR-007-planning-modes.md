# ADR-007: Four-Tier Planning Modes

## Status

Accepted

## Context

Automaker executes AI agents to implement features. Different features require different levels of planning and oversight:

**Feature Complexity Spectrum**:
- **Simple Features**: "Fix typo in README" - Minimal planning needed
- **Moderate Features**: "Add login form" - Some planning helpful
- **Complex Features**: "Implement user authentication system" - Requires detailed plan
- **Very Complex**: "Refactor entire backend architecture" - Requires multi-agent approach

**User Preferences**:
- Some users want agents to just "do it" without planning overhead
- Some users want to review and approve plans before execution
- Some users want comprehensive plans with multiple agents working in parallel
- Different features merit different approaches

**Requirements**:
- **Flexibility**: Support different planning levels for different features
- **User Control**: Let users choose planning approach
- **Efficiency**: Skip unnecessary planning for simple tasks
- **Safety**: Require planning for complex or risky features
- **Transparency**: Show plans to users before execution
- **Approval Workflow**: Allow users to review and modify plans

## Decision

Implement **Four-Tier Planning Modes** with distinct behaviors:

1. **Skip** (`skip`): Direct execution, no planning phase
2. **Lite** (`lite`): Quick outline, then immediate execution
3. **Spec** (`spec`): Detailed plan, wait for user approval, then execute
4. **Full** (`full`): Multi-agent parallel execution with comprehensive planning

**Configuration** (in Feature JSON):
```json
{
  "id": "feature-uuid",
  "title": "Implement authentication",
  "planningMode": "spec",
  "thinkingLevel": "medium"
}
```

**Default Mode**: `spec` (balance of safety and efficiency)

## Planning Mode Details

### 1. Skip Mode (`skip`)

**Description**: Agent executes immediately without creating a plan.

**Use Cases**:
- Trivial changes (typos, simple fixes)
- Well-understood tasks
- Emergency fixes (speed over quality)
- Features where planning provides no value

**Flow**:
```
User creates feature (planningMode: "skip")
    ↓
Agent starts immediately
    ↓
Agent uses tools to implement
    ↓
Agent completes
    ↓
User reviews result
```

**Pros**:
- Fastest execution (no planning overhead)
- Minimal API usage (no planning prompt)
- Simple workflow

**Cons**:
- No chance to review approach
- Agent may take suboptimal path
- Harder to debug if goes wrong
- No plan documentation

**Example Prompt**:
```
Implement this feature immediately: Fix typo in README line 42
```

### 2. Lite Mode (`lite`)

**Description**: Agent creates quick outline (bullet points), then proceeds immediately to execution.

**Use Cases**:
- Small features (single file, minor refactor)
- Exploratory work
- Features where some direction helpful but approval not needed
- "Get the gist" planning

**Flow**:
```
User creates feature (planningMode: "lite")
    ↓
Agent creates outline (bullet points, high-level steps)
    ↓
Plan displayed in UI (non-blocking)
    ↓
Agent proceeds to execution immediately
    ↓
Agent completes
    ↓
User reviews result
```

**Pros**:
- Provides direction to agent
- User sees what agent plans to do (while it's executing)
- Minimal delay (outline is quick)
- Documents approach

**Cons**:
- No approval step (agent may be doing wrong thing)
- Outline may be too high-level
- User can't modify plan before execution

**Example Prompt**:
```
Create a quick outline for this feature, then proceed:
Add a login form to the homepage

Your outline should:
- List the main files you'll modify
- Describe the approach in 3-5 bullet points
- Then proceed with implementation
```

### 3. Spec Mode (`spec`) - DEFAULT

**Description**: Agent creates detailed specification, waits for user approval, then executes.

**Use Cases**:
- Medium to large features
- Features where architecture decisions matter
- When user wants to review approach before code is written
- Default mode for most features

**Flow**:
```
User creates feature (planningMode: "spec")
    ↓
Agent creates detailed plan:
  - Architecture decisions
  - Files to create/modify
  - Step-by-step implementation
  - Testing approach
    ↓
Plan displayed in UI (blocking)
    ↓
User reviews plan:
  - Approve → Agent executes
  - Modify → Edit plan, then approve
  - Reject → Start over
    ↓
Agent executes with approved plan
    ↓
Agent completes
```

**Pros**:
- User can review and correct approach before execution
- Agent has clear direction from approved plan
- Reduces risk of wrong implementation
- Forces agent to think through architecture
- Plan serves as documentation

**Cons**:
- Slower (requires approval step)
- More API usage (planning + execution)
- User must review plans (overhead)
- Agent may still deviate from plan

**Example Prompt**:
```
Create a detailed specification for this feature:
Implement user authentication with JWT tokens

Your plan should include:
1. Architecture approach (which files, what changes)
2. Step-by-step implementation plan
3. Testing strategy
4. Potential issues and mitigations

Wait for my approval before proceeding with implementation.
```

### 4. Full Mode (`full`)

**Description**: Multi-agent parallel execution with comprehensive planning and specialized agents.

**Use Cases**:
- Very large features (entire modules, major refactors)
- Features requiring multiple areas of expertise
- High-risk features requiring thorough review
- When user wants maximum quality over speed

**Flow**:
```
User creates feature (planningMode: "full")
    ↓
Three agents spawned in parallel:
  ├─ Planning Agent: Creates comprehensive plan
  ├─ Frontend Agent: Plans UI/UX implementation
  └─ Backend Agent: Plans server-side implementation
    ↓
Plans consolidated into master plan
    ↓
Master plan displayed for approval
    ↓
User approves
    ↓
Execution agents work in parallel:
  ├─ Frontend Agent implements UI
  ├─ Backend Agent implements server
  └─ Integration Agent handles integration
    ↓
All agents complete
    ↓
User reviews consolidated result
```

**Pros**:
- Parallel execution (faster overall)
- Specialized agents for different concerns
- Comprehensive planning reduces risk
- Highest quality output

**Cons**:
- Slowest (planning + approval + parallel execution)
- Highest API usage (multiple agents)
- Most complex (coordination overhead)
- May be overkill for many features
- Requires sophisticated orchestration

**Example Prompt**:
```
Planning Agent: Create comprehensive plan for implementing full-stack e-commerce checkout system.

Frontend Agent: Plan the checkout UI components, forms, validation.

Backend Agent: Plan the order processing, payment integration, inventory management.

After planning, wait for user approval of master plan, then execute in parallel.
```

## Decision Matrix

| Feature Type | Recommended Mode | Rationale |
|--------------|------------------|-----------|
| Typo fix, simple bug | `skip` | Planning unnecessary |
| Add single function | `lite` | Quick outline sufficient |
| Add feature to existing file | `lite` | Direction helpful, not critical |
| Add new component (React) | `spec` | Architecture decisions matter |
| Add API endpoint | `spec` | Need to review approach |
| Refactor module | `spec` | High risk, need review |
| Add authentication | `full` | Complex, multiple areas |
| Major architecture change | `full` | Highest risk, needs thoroughness |

## Implementation

### Mode Selection

**In Feature JSON**:
```json
{
  "planningMode": "spec"
}
```

**In UI** (dropdown in Create Feature dialog):
```typescript
const planningModes = [
  { value: 'skip', label: 'Skip (Direct Execution)', description: 'No planning, just do it' },
  { value: 'lite', label: 'Lite (Quick Outline)', description: 'Quick outline, then execute' },
  { value: 'spec', label: 'Spec (Plan + Approve)', description: 'Detailed plan, wait for approval' },
  { value: 'full', label: 'Full (Multi-Agent)', description: 'Comprehensive plan, parallel execution' }
];
```

**Default** (from settings):
```json
{
  "defaults": {
    "planningMode": "spec"
  }
}
```

### Execution Flow

**Code** (`apps/server/src/services/AgentService.ts`):

```typescript
async executeFeature(feature: Feature): Promise<void> {
  switch (feature.planningMode) {
    case 'skip':
      await this.executeDirectly(feature);
      break;

    case 'lite':
      await this.executeWithLitePlan(feature);
      break;

    case 'spec':
      await this.executeWithSpecPlan(feature);
      break;

    case 'full':
      await this.executeWithFullPlan(feature);
      break;
  }
}

private async executeWithSpecPlan(feature: Feature): Promise<void> {
  // Phase 1: Create plan
  const plan = await this.createPlan(feature);
  await this.savePlan(feature.id, plan);

  // Emit plan for UI
  this.events.emit('plan:created', { featureId: feature.id, plan });

  // Phase 2: Wait for approval (blocking)
  await this.waitForApproval(feature.id);

  // Phase 3: Execute with approved plan
  await this.executeAgent(feature, { plan });
}

private async executeWithFullPlan(feature: Feature): Promise<void> {
  // Spawn multiple agents in parallel
  const planningAgent = this.spawnAgent('planning');
  const frontendAgent = this.spawnAgent('frontend');
  const backendAgent = this.spawnAgent('backend');

  // Create plans in parallel
  const [planPlan, frontendPlan, backendPlan] = await Promise.all([
    planningAgent.createPlan(feature),
    frontendAgent.createPlan(feature),
    backendAgent.createPlan(feature)
  ]);

  // Consolidate plans
  const masterPlan = this.consolidatePlans([planPlan, frontendPlan, backendPlan]);
  await this.savePlan(feature.id, masterPlan);

  // Wait for approval
  await this.waitForApproval(feature.id);

  // Execute in parallel
  await Promise.all([
    frontendAgent.execute(masterPlan.frontend),
    backendAgent.execute(masterPlan.backend),
    integrationAgent.execute(masterPlan.integration)
  ]);
}
```

### Plan Schema

**Stored in** `.automaker/features/{featureId}/plan.md`:

```markdown
# Implementation Plan: User Authentication

## Overview
Implement JWT-based authentication system with refresh tokens.

## Architecture

### Backend Changes
- Create `apps/server/src/auth/` module
- Add JWT token generation/validation
- Add refresh token rotation
- Add password hashing (bcrypt)

### Frontend Changes
- Create login form component
- Add auth context provider
- Add protected route wrapper
- Add token refresh logic

## Implementation Steps

1. **Setup** (5 min)
   - Install dependencies: bcryptjs, jsonwebtoken
   - Create auth module structure

2. **Backend Implementation** (20 min)
   - Implement `generateToken()` function
   - Implement `verifyToken()` function
   - Add `/auth/login` endpoint
   - Add `/auth/refresh` endpoint

3. **Frontend Implementation** (15 min)
   - Create `LoginForm.tsx` component
   - Create `AuthProvider.tsx`
   - Add token storage (localStorage)
   - Add token refresh on 401 responses

4. **Testing** (10 min)
   - Test login flow
   - Test token refresh
   - Test protected routes
   - Test logout

## Testing Strategy
- Unit tests for auth functions
- Integration tests for login endpoint
- E2E tests for login flow

## Potential Issues
- Token expiration handling: Use refresh tokens
- XSS attacks: Store tokens in httpOnly cookies (future)
- CSRF attacks: Implement CSRF tokens (future)

## Estimated Time
50 minutes total
```

## User Experience

### UI Flow (Spec Mode)

```
┌─────────────────────────────────────────────┐
│  Create Feature                             │
├─────────────────────────────────────────────┤
│  Title: Add login form                      │
│  Description: Create login component...     │
│  Planning Mode: [Spec ▼]                    │
│            - Skip (Direct Execution)        │
│            - Lite (Quick Outline)           │
│            ✓ Spec (Plan + Approve)          │
│            - Full (Multi-Agent)             │
│                                             │
│  [Create]                                   │
└─────────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────────┐
│  Agent: Creating Plan...                    │
├─────────────────────────────────────────────┤
│  Generating detailed specification...       │
│  ⏳ 5 seconds remaining                     │
└─────────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────────┐
│  Plan Ready for Review                      │
├─────────────────────────────────────────────┤
│  # Implementation Plan                      │
│  ## Architecture                            │
│  Create LoginForm.tsx, AuthProvider.tsx...  │
│                                             │
│  ## Steps                                   │
│  1. Create LoginForm component             │
│  2. Add auth context                       │
│  3. Implement login endpoint               │
│                                             │
│  [Approve & Execute] [Modify] [Reject]     │
└─────────────────────────────────────────────┘
              ↓ (user clicks Approve)
┌─────────────────────────────────────────────┐
│  Agent: Executing Plan...                   │
├─────────────────────────────────────────────┤
│  ✓ Step 1: Created LoginForm.tsx           │
│  ⏳ Step 2: Creating AuthProvider...        │
│  ⏳ Step 3: Creating endpoint...            │
└─────────────────────────────────────────────┘
```

## API Usage Impact

| Mode | Planning Tokens | Execution Tokens | Total Time |
|------|-----------------|------------------|------------|
| `skip` | 0 | 5K-20K | 30s-5min |
| `lite` | 1K-3K | 5K-20K | 45s-6min |
| `spec` | 3K-10K | 5K-20K | 2min-10min |
| `full` | 10K-30K (×3 agents) | 10K-40K | 5min-20min |

**Note**: Full mode spawns 3 agents, so planning cost is 3×, but parallel execution reduces total time.

## Future Enhancements

- **Adaptive Planning**: Auto-select mode based on feature complexity
- **Plan Templates**: Reusable plan templates for common patterns
- **Plan Modification**: Allow user to edit plan before execution
- **Plan Validation**: Check plan for potential issues before approval
- **Plan Comparison**: Compare actual execution to planned approach
- **Hybrid Modes**: Custom combinations (e.g., spec + parallel execution)

## Alternatives Considered

### 1. Single Planning Mode

**Description**: All features go through same planning process.

**Why Not Chosen**:
- **Inefficiency**: Simple features don't need planning overhead
- **User Frustration**: Users want choice based on feature complexity
- **Inflexibility**: One size doesn't fit all

### 2. Binary Planning (Plan vs. No Plan)

**Description**: Only two modes: with planning or without.

**Why Not Chosen**:
- **Missing Middle Ground**: No option for "some planning but don't block"
- **Coarse Control**: Users need more granular control
- **Limited Flexibility**: Can't scale from trivial to complex features

### 3. Continuous Planning (Always Planning, Always Approval)

**Description**: Every feature must be planned and approved.

**Why Not Chosen**:
- **Overhead**: Every change requires planning (even typos)
- **Slow**: Cannot make quick fixes
- **User Resistance**: Too much friction for simple tasks

## Related ADRs

- [ADR-006](ADR-006-claude-agent-sdk.md) - Agent SDK execution
- [ADR-001](ADR-001-event-driven-architecture.md) - Streaming plan updates

## References

- Code: `libs/types/src/feature.ts` - PlanningMode enum
- Code: `apps/server/src/services/AgentService.ts` - Mode execution logic
- Guides: [Planning Modes Guide](../../scope/guides/planning-modes.md) - User-facing documentation

## Date

2026-01-25

## Decision Makers

- Original: Automaker development team (inferred from code)
- Documented: KFID adoption process
