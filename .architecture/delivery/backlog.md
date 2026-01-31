# Project Backlog

Last Updated: 2026-01-31

## Overview

This backlog tracks work items identified through reviews, change requests, and ongoing development. Items are prioritized by severity and business impact.

---

## CRITICAL (Security - Immediate Action Required)

_All CRITICAL items resolved on 2026-01-28_

---

## HIGH Priority

### ARCH-001: Decompose AutoModeService God Class

**Source:** Review 2026-01-28
**Status:** Complete (Steps 1-10 done)
**Owner:** Jacques
**Branch:** `feature/provider-ux-enhancements`

**Description:** `auto-mode-service.ts` was 4,693 lines with 10+ responsibilities, violating Single Responsibility Principle. Now 1,436 lines (69% reduction) with 4,501 lines extracted to 10 focused sub-services. Facade delegates all feature execution, agent running, pipeline execution, auto-loop management, and supporting concerns to dedicated services.

**Affected Files:**

- `apps/server/src/services/auto-mode-service.ts` (facade, 1,436 lines)
- `apps/server/src/services/auto-mode/` (directory, 11 files)

**Extracted Services** (in `apps/server/src/services/auto-mode/`):

| Step | Service                            | Lines | Responsibility                                                                |
| ---- | ---------------------------------- | ----- | ----------------------------------------------------------------------------- |
| 1    | `ExecutionStateService`            | 142   | Persist/load feature execution state to disk                                  |
| 2    | `LearningExtractionService`        | 203   | Extract learnings from agent output for future context                        |
| 3    | `FeatureDataService`               | 192   | Feature file I/O: load, save, status updates                                  |
| 4    | `PromptBuilderService`             | 108   | Construct agent prompts from feature data and context                         |
| 5    | _(Deferred - PlanApprovalService)_ | -     | `resolvePlanApproval` remains in facade; tightly coupled to orchestration     |
| 6    | `FailureTrackerService`            | 70    | Track consecutive failures and retry decisions                                |
| 7a   | `RunningFeaturesRegistry`          | 129   | Shared registry of currently running features                                 |
| 7b   | `AutoLoopService`                  | 597   | Auto-mode loop lifecycle, per-project/worktree state                          |
| 8    | `PipelineExecutionService`         | 321   | Multi-step pipeline execution for features                                    |
| 9    | `AgentRunnerService`               | 1,464 | Agent lifecycle, tool config, conversation management, plan approval          |
| 10   | `FeatureExecutionService`          | 1,234 | Feature execution lifecycle: execute, resume, follow-up, verify, commit, stop |

**Architecture Decisions:**

- **Dependency Injection**: AutoModeService constructor accepts optional `deps` object with all services; defaults to `new` if not provided
- **Callback Injection**: Services needing facade methods receive typed callbacks (`ExecuteFeatureFn`, `RunAgentFn`, `EmitAutoModeEventFn`, etc.) to avoid circular dependencies
- **Shared State Injection**: `pendingApprovals` Map passed by reference to AgentRunnerService; `RunningFeaturesRegistry` shared across services
- **Facade Pattern**: AutoModeService public API unchanged; all callers unaffected
- **Barrel Exports**: `auto-mode/index.ts` re-exports all services and types

**Remaining in Facade (orchestration-level concerns):**

- `analyzeProject` - project analysis with provider resolution
- `loadPendingFeatures` - dependency-aware feature loading
- `resolvePlanApproval` - plan approval recovery orchestration
- `resumeInterruptedFeatures` - server restart recovery
- `updateFeatureStatus` - notification and sync orchestration
- Status/query methods - thin queries over registry and autoLoopService

**Acceptance Criteria:**

- [x] Service decomposed into focused services (10 extracted)
- [x] Facade reduced from 4,693 to 1,436 lines (69% reduction)
- [ ] No service exceeds 1,000 lines (AgentRunnerService: 1,464; FeatureExecutionService: 1,234 - see note)
- [x] All existing tests pass (59/59 auto-mode tests pass)
- [ ] Integration tests updated

**Note:** AgentRunnerService (1,464) and FeatureExecutionService (1,234) exceed the 1,000-line threshold. AgentRunnerService's 856-line `runAgent` was decomposed into 7 private methods. Further splitting these would add DI complexity without proportionate benefit. Consider revisiting if they grow further.

---

### ARCH-002: Consolidate Duplicate Error Handlers

**Source:** Review 2026-01-28
**Status:** Complete
**Owner:** Jacques
**Branch:** `feature/provider-ux-enhancements`

**Description:** Two error handler implementations existed with divergent behavior. Investigation found:

- `libs/utils/src/error-handler.ts` — canonical, actively used by 15+ files
- `apps/server/src/lib/error-handler.ts` — dead code, only imported by 1 test file
- `apps/server/src/routes/common.ts` — duplicate `getErrorMessage` identical to `@automaker/utils`

**Resolution:**

1. Deleted dead `apps/server/src/lib/error-handler.ts` (unused in production)
2. Removed error-handler tests from `cli-integration.test.ts` (tested dead code)
3. Changed `routes/common.ts` to re-export `getErrorMessage` from `@automaker/utils` (176 downstream files unaffected)

**Acceptance Criteria:**

- [x] Single error handler in `@automaker/utils`
- [x] Server's duplicate removed
- [x] All imports updated (via re-export in `routes/common.ts`)

---

### ARCH-003: Add Runtime Schema Validation

**Source:** Review 2026-01-28
**Status:** Open
**Owner:** TBD

**Description:** No runtime validation for API inputs - malformed data can corrupt storage.

**Recommendation:** Add Zod schemas for:

- `Feature` type
- `GlobalSettings` type
- `ProjectSettings` type
- API request/response bodies

**Acceptance Criteria:**

- [ ] Zod schemas created for core types
- [ ] Validation middleware added to routes
- [ ] Invalid inputs return 400 with clear errors

---

### ARCH-004: Remove Duplicate atomicWriteJson Implementations

**Source:** Review 2026-01-28
**Status:** Complete
**Owner:** Jacques
**Branch:** `feature/provider-ux-enhancements`

**Description:** `atomicWriteJson` duplicated in 3 service files instead of using `@automaker/utils`. (`settings-service.ts` was already using `@automaker/utils`.)

**Affected Files:**

- `apps/server/src/services/event-history-service.ts` — local `atomicWriteJson` removed, import added from `@automaker/utils`
- `apps/server/src/services/notification-service.ts` — local `atomicWriteJson` removed, import added from `@automaker/utils`
- `apps/server/src/services/pipeline-service.ts` — local `atomicWriteJson` removed, import added from `@automaker/utils`
- `apps/server/tests/unit/services/pipeline-service.test.ts` — mock updated to provide `secureFs` from `@automaker/platform`

**Acceptance Criteria:**

- [x] Local implementations removed from all 3 files (settings-service was already correct)
- [x] Imports updated to use `@automaker/utils`
- [x] All tests pass (1,172/1,172)

---

### TEST-001: Add Tests for libs/spec-parser

**Source:** Review 2026-01-28
**Status:** Open
**Owner:** TBD

**Description:** `libs/spec-parser/` has 5 source files with no test coverage.

**Affected Files:**

- `libs/spec-parser/src/` (all files)

**Acceptance Criteria:**

- [ ] Unit tests created for all exported functions
- [ ] Coverage >= 80%
- [ ] Edge cases tested (malformed input, empty input)

---

### TEST-002: Enable Route Handler Coverage

**Source:** Review 2026-01-28
**Status:** Open
**Owner:** TBD

**Description:** 100+ route handlers excluded from coverage via `vitest.config.ts`.

**Affected Files:**

- `apps/server/vitest.config.ts:17-18`

**Acceptance Criteria:**

- [ ] Coverage exclusion removed for routes
- [ ] Integration tests added for critical routes
- [ ] Coverage thresholds met

---

### SEC-004: Encrypt Credentials at Rest

**Source:** Review 2026-01-28
**Status:** Open
**Owner:** TBD

**Description:** `credentials.json` stores API keys in plaintext.

**Recommendation:**

- Option A: Use OS keychain (keytar, libsecret)
- Option B: Encrypt with machine-derived key

**Acceptance Criteria:**

- [ ] Credentials encrypted or stored in keychain
- [ ] Migration path for existing credentials
- [ ] Documentation updated

---

## MEDIUM Priority

### CODE-001: Replace console.\* with Logger

**Source:** Review 2026-01-28
**Status:** Open

**Description:** 30+ instances of `console.log/warn/error` in production code.

**Primary File:** `apps/server/src/services/auto-mode-service.ts` (20+ instances)

---

### CODE-002: Address @ts-nocheck Files

**Source:** Review 2026-01-28
**Status:** Open

**Affected Files:**

- `apps/ui/src/hooks/use-responsive-kanban.ts`
- `apps/ui/src/hooks/use-electron-agent.ts`
- `apps/ui/src/components/views/board-view/hooks/use-board-column-features.ts`
- `apps/ui/src/components/views/board-view/hooks/use-board-actions.ts`
- `apps/ui/src/components/views/settings-view/api-keys/hooks/use-api-key-management.ts`
- `apps/ui/src/components/views/github-issues-view/hooks/use-issue-validation.ts`

---

### CODE-003: Remove Deprecated Code

**Source:** Review 2026-01-28
**Status:** Open

**Description:** 8 `@deprecated` markers with legacy code.

---

### DOC-001: Create Missing \_index.md Files

**Source:** Review 2026-01-28
**Status:** Open

**Affected:**

- `.architecture/design/c4/_index.md`
- `.architecture/integration/api-contracts/_index.md`

---

### API-001: Standardize Response Envelopes

**Source:** Review 2026-01-28
**Status:** Open

**Description:** Inconsistent response format (`{success, data}` vs `{success, features}`).

---

## Completed

| ID      | Description                                                                       | Completed  |
| ------- | --------------------------------------------------------------------------------- | ---------- |
| SEC-001 | Command Injection in Git Operations - Fixed with execGitCommand array-based calls | 2026-01-28 |
| SEC-002 | Unsafe .env Parsing - Replaced with safe parsing loop                             | 2026-01-28 |
| SEC-003 | Auth Bypass Production Check - Added NODE_ENV guard                               | 2026-01-28 |

---

## Notes

- CRITICAL items should block production releases
- HIGH items should be addressed within current or next sprint
- MEDIUM items can be addressed opportunistically
- Review report: `.architecture/verification/reviews/review-2026-01-28.md`
