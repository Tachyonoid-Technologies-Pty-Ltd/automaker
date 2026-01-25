# Verification

Documentation of **quality assurance**, **reviews**, **audits**, and **session reports**.

## Purpose

This folder contains test plans, review reports, audit results, and session documentation that verify Automaker's quality and compliance.

## Contents

| Folder/File | Description | Status |
|-------------|-------------|--------|
| [sessions/](sessions/) | Session handoff reports | To be created |
| [reviews/](reviews/) | Code and documentation reviews | To be created |
| [audits/](audits/) | Compliance and gap audits | To be created |
| [change-requests/](change-requests/) | Formal change requests | Empty |
| [amendments/](amendments/) | Gate amendments | Empty |
| [test-plan.md](test-plan.md) | Testing strategy and coverage | To be created |
| [quality-gates.md](quality-gates.md) | Quality checkpoints | To be created |

## Testing Strategy

### End-to-End Testing (Playwright)

**Location**: `apps/ui/tests/e2e/`
**Framework**: Playwright
**Browser**: Chromium
**Coverage**: User workflows, UI interactions

**Commands**:
```bash
npm run test            # Headless E2E
npm run test:headed     # Browser visible
```

### Unit Testing (Vitest)

**Framework**: Vitest 4.0.16
**Coverage**: Server logic, shared packages

**Commands**:
```bash
npm run test:server              # Server tests
npm run test:server:coverage     # With coverage
npm run test:packages            # Shared packages
npm run test:all                 # All unit tests
```

### Mock Agent Mode

**Environment**: `AUTOMAKER_MOCK_AGENT=true`
**Purpose**: CI testing without real Claude API calls
**Usage**: Automated testing pipelines

## Quality Gates

### Documentation Sign-off Gate

**Required**:
- [ ] All core documentation complete
- [ ] C4 diagrams created
- [ ] API contracts documented
- [ ] User flows documented
- [ ] 90%+ completeness score

### Code Review Standards

- TypeScript strict mode
- ESLint passing
- Prettier formatting
- No console errors
- Tests passing

## Session Reports

Format: `session-YYYY-MM-DD.md`
Contents:
- Work accomplished
- Decisions made
- Pending items
- Blockers identified

## Review Types

1. **Architecture Review**: Design patterns, structure
2. **Code Review**: Implementation quality
3. **Security Review**: Vulnerabilities, safety
4. **Documentation Review**: Completeness, accuracy
5. **UX Review**: Usability, accessibility

## Sources

- apps/ui/tests/
- apps/server/tests/
- Playwright config
- Vitest config
- Test coverage reports
