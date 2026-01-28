# Project Backlog

Last Updated: 2026-01-28

## Overview

This backlog tracks work items identified through reviews, change requests, and ongoing development. Items are prioritized by severity and business impact.

---

## CRITICAL (Security - Immediate Action Required)

_All CRITICAL items resolved on 2026-01-28_

---

## HIGH Priority

### ARCH-001: Decompose AutoModeService God Class

**Source:** Review 2026-01-28
**Status:** Open
**Owner:** TBD

**Description:** `auto-mode-service.ts` is 4693 lines with 10+ responsibilities, violating Single Responsibility Principle.

**Affected Files:**

- `apps/server/src/services/auto-mode-service.ts`

**Recommendation:** Extract into focused services:

- `PlanGenerationService` - Plan creation and approval
- `TaskExecutionService` - Feature task execution
- `WorktreeExecutionService` - Worktree-specific execution
- `ConcurrencyManager` - Parallel execution management
- `LearningService` - Learning extraction/recording

**Acceptance Criteria:**

- [ ] Service decomposed into 4-5 focused services
- [ ] No service exceeds 1000 lines
- [ ] All existing tests pass
- [ ] Integration tests updated

---

### ARCH-002: Consolidate Duplicate Error Handlers

**Source:** Review 2026-01-28
**Status:** Open
**Owner:** TBD

**Description:** Two error handler implementations exist with divergent behavior.

**Affected Files:**

- `libs/utils/src/error-handler.ts` (canonical)
- `apps/server/src/lib/error-handler.ts` (duplicate)

**Fix:**

1. Move unique functionality from server's error-handler to `@automaker/utils`
2. Delete `apps/server/src/lib/error-handler.ts`
3. Update all imports to use `@automaker/utils`

**Acceptance Criteria:**

- [ ] Single error handler in `@automaker/utils`
- [ ] Server's duplicate removed
- [ ] All imports updated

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
**Status:** Open
**Owner:** TBD

**Description:** `atomicWriteJson` and `readJsonFile` duplicated in 4 service files instead of using `@automaker/utils`.

**Affected Files:**

- `apps/server/src/services/event-history-service.ts:40-71`
- `apps/server/src/services/notification-service.ts:25-57`
- `apps/server/src/services/pipeline-service.ts:25-57`
- `apps/server/src/services/settings-service.ts:60-76`

**Fix:** Import from `@automaker/utils`:

```typescript
import { atomicWriteJson, readJsonFile, readJsonWithRecovery } from '@automaker/utils';
```

**Acceptance Criteria:**

- [ ] Local implementations removed from all 4 files
- [ ] Imports updated to use `@automaker/utils`
- [ ] All tests pass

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
