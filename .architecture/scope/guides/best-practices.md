# Best Practices Guide

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: experience + code-analysis -->
<!-- Status: generated -->

## Overview

This guide provides best practices for using Automaker effectively, covering feature descriptions, context files, model selection, and workflow optimization.

## Writing Effective Feature Descriptions

### The STAR Framework

**S**ituation - **T**ask - **A**cceptance - **R**eferences

#### Situation (Context)

Explain the current state and why the feature is needed:

```markdown
## Situation

Currently, users must manually refresh the page to see new comments.
This creates a poor UX and users miss real-time updates.
```

#### Task (What to Build)

Clear, specific requirements:

```markdown
## Task

Implement real-time comment updates using WebSocket.

Features:

- New comments appear automatically (no refresh)
- Comment count updates in real-time
- Visual indicator when new comments arrive
- Scroll to new comment on click
```

#### Acceptance Criteria

Testable conditions for "done":

```markdown
## Acceptance Criteria

Given I am viewing a post with comments
When another user posts a comment
Then I see the new comment appear within 1 second
And the comment count increments
And a notification badge appears
And clicking the badge scrolls to the new comment
```

#### References (Optional)

Links to designs, specs, or related features:

```markdown
## References

- Design mockup: .automaker/features/{id}/images/comments-mockup.png
- API spec: .automaker/context/api-design.md
- Similar feature: Feature #123 (real-time notifications)
```

### Description Best Practices

#### ✅ DO

**Be Specific**:

```markdown
❌ Add validation
✅ Add email validation to registration form (RFC 5322 compliant)
```

**Include Edge Cases**:

```markdown
Handle edge cases:

- Empty comment (show error)
- Comment > 1000 chars (truncate with "show more")
- Deleted user (show "[deleted]" as author)
```

**Specify Error Handling**:

```markdown
Error Handling:

- Network failure: Show retry button
- Invalid input: Display inline error message
- Server error: Toast notification with error details
```

**Provide Examples**:

```markdown
Example API Response:
{
"id": "comment-123",
"text": "Great post!",
"author": "user-456",
"createdAt": "2026-01-25T10:00:00Z"
}
```

#### ❌ DON'T

**Be Vague**:

```markdown
❌ Make it faster
❌ Fix the bug
❌ Improve UX
```

**Assume Implementation**:

```markdown
❌ Use Redis for caching (let agent choose best approach)
✅ Add caching to improve response time (agent picks implementation)
```

**Include Multiple Features**:

```markdown
❌ Add comments, likes, and sharing (split into separate features)
✅ Add comment system (focused, single responsibility)
```

### Description Templates

#### Bug Fix Template

```markdown
## Bug Description

[What's broken and how to reproduce]

## Expected Behavior

[What should happen]

## Actual Behavior

[What actually happens]

## Steps to Reproduce

1. Step 1
2. Step 2
3. Error occurs

## Acceptance Criteria

- [ ] Bug no longer occurs
- [ ] Regression test added
- [ ] Related edge cases fixed
```

#### Feature Template

```markdown
## Overview

[Brief description of feature]

## Requirements

- Requirement 1
- Requirement 2
- Requirement 3

## Acceptance Criteria

Given [context]
When [action]
Then [expected result]

## UI/UX Notes

[Visual specifications, interactions, flows]

## Technical Constraints

[Performance, compatibility, security requirements]
```

#### Refactor Template

```markdown
## Current State

[What exists now and why it needs refactoring]

## Proposed Changes

[What should change]

## Goals

- Goal 1 (e.g., improve performance)
- Goal 2 (e.g., reduce complexity)
- Goal 3 (e.g., better testability)

## Success Criteria

- [ ] Existing tests still pass
- [ ] New structure documented
- [ ] No breaking changes to API
```

## Context Files Strategy

### What to Include

#### Essential Context Files

**1. CLAUDE.md** - Project-specific instructions

```markdown
# Project: MyApp

## Architecture

- Monorepo with apps/ and packages/
- React frontend, Express backend
- PostgreSQL database

## Code Style

- Use functional components (no classes)
- Prefer async/await over promises
- All functions must have TypeScript types

## Testing

- Unit tests required for all services
- E2E tests for critical user flows
- Run `npm test` before committing
```

**2. coding-standards.md** - Code conventions

```markdown
# Coding Standards

## TypeScript

- Strict mode enabled
- No `any` types
- Explicit return types for functions

## React

- Hooks over class components
- Named exports over default
- Props interfaces in separate file

## Error Handling

- Use custom Error classes
- Always log errors
- User-facing errors must be user-friendly
```

**3. api-design.md** - API contracts

```markdown
# API Design Standards

## REST Endpoints

- Use plural nouns: /users not /user
- Nested resources: /users/:id/posts
- Consistent error format

## Response Format

{
"data": { ... },
"error": null,
"meta": { "timestamp": "..." }
}
```

### Context File Best Practices

#### ✅ DO

**Keep Updated**:

- Review quarterly
- Update when patterns change
- Remove outdated guidance

**Be Concise**:

- Bullet points over paragraphs
- Code examples for clarity
- Focus on what's different from conventions

**Organize Logically**:

```
.automaker/context/
├── CLAUDE.md (overview)
├── architecture/
│   ├── backend.md
│   └── frontend.md
├── standards/
│   ├── coding-style.md
│   └── testing.md
└── examples/
    ├── api-endpoint.ts
    └── react-component.tsx
```

#### ❌ DON'T

**Don't Duplicate Public Docs**:

```markdown
❌ React Hooks are... (agent already knows)
✅ We use custom hooks in /hooks/, see useAuth.ts for pattern
```

**Don't Include Secrets**:

```markdown
❌ API_KEY=sk-ant-... (use environment variables)
✅ Set ANTHROPIC_API_KEY in .env
```

**Don't Overload**:

```markdown
❌ 50 files, 100KB of context (too much)
✅ 10-15 essential files, ~2MB total
```

### Context File Size Guidelines

| File Type            | Recommended Size  | Maximum Size             |
| -------------------- | ----------------- | ------------------------ |
| Overview (CLAUDE.md) | 200-500 lines     | 1000 lines               |
| Standards            | 100-300 lines     | 500 lines                |
| Examples             | Focused snippets  | Full file if < 200 lines |
| Images               | Diagrams, mockups | < 500KB each             |

## Model Selection

### Model Characteristics

| Model      | Speed  | Cost | Quality   | Best For                        |
| ---------- | ------ | ---- | --------- | ------------------------------- |
| **Haiku**  | Fast   | $    | Good      | Simple tasks, quick iterations  |
| **Sonnet** | Medium | $$   | Great     | Most features, balanced choice  |
| **Opus**   | Slow   | $$$  | Excellent | Complex features, critical code |

### When to Use Each Model

#### Haiku (Fast & Economical)

✅ **Use For**:

- Bug fixes (< 5 files)
- Simple feature additions
- Test writing
- Documentation updates
- Commit message generation
- File descriptions
- Quick enhancements

❌ **Avoid For**:

- Complex architectural decisions
- Critical security code
- Multi-component refactors

#### Sonnet (Balanced - Recommended Default)

✅ **Use For**:

- Most feature development
- Moderate refactors (5-10 files)
- API endpoint creation
- UI component development
- Standard CRUD operations
- Integration tasks

This is the **recommended default** for 80% of features.

#### Opus (Powerful & Thorough)

✅ **Use For**:

- Complex architectural changes
- Critical security implementations
- Performance optimization
- Multi-system integration
- Complex algorithm implementation
- Features with high business risk

❌ **Avoid For**:

- Simple, repetitive tasks (waste of cost/time)

### Phase-Specific Model Configuration

Different tasks benefit from different models:

```typescript
phaseModels: {
  // Fast tasks - use Haiku
  fileDescriptionModel: { model: 'claude-haiku' },
  commitMessageModel: { model: 'claude-haiku' },

  // Standard tasks - use Sonnet
  enhancementModel: { model: 'claude-sonnet' },
  featureGenerationModel: { model: 'claude-sonnet' },
  validationModel: { model: 'claude-sonnet' },

  // Complex tasks - use Opus
  specGenerationModel: {
    model: 'claude-opus',
    thinkingLevel: 'high'  // Deep analysis
  }
}
```

## Dependency Management

### When to Use Dependencies

✅ **Good Dependency**:

```
Feature A: "Add User model and database schema"
Feature B: "Add user registration endpoint" (depends on A)
```

Clear: B needs A's User model to exist.

❌ **Bad Dependency**:

```
Feature A: "Add homepage"
Feature B: "Add about page" (depends on A)
```

Unnecessary: B doesn't actually need A.

### Dependency Best Practices

#### Keep Dependencies Minimal

- Only add when truly required
- Avoid "nice to have" dependencies
- Prefer parallel execution when possible

#### Document Why

In feature description:

```markdown
## Dependencies

Depends on Feature #123 (User Authentication)

Reason: This feature needs the JWT middleware and User model
implemented in #123.
```

#### Verify Completion

Before approving depended-upon feature:

- Run tests
- Verify all acceptance criteria met
- Ensure no breaking changes

### Breaking Dependency Cycles

❌ **Circular Dependency**:

```
Feature A depends on Feature B
Feature B depends on Feature A
→ Neither can start (blocked)
```

✅ **Solution - Extract Common**:

```
Feature C: "Add shared User types"
Feature A: "Add User service" (depends on C)
Feature B: "Add User UI" (depends on C)
→ C first, then A and B in parallel
```

## Worktree Management

### Worktree Lifecycle

**Creation** (automatic):

- Feature moves to In Progress
- Worktree created at `.automaker/worktrees/{featureId}`

**Usage**:

- Agent works in isolated environment
- Main branch unaffected
- Can inspect changes anytime

**Cleanup**:

- After merge: Delete worktree
- After rejection: Keep or delete (your choice)

### Worktree Best Practices

#### ✅ DO

**Inspect Before Approving**:

```bash
cd .automaker/worktrees/{featureId}
git diff master
npm test
npm run lint
```

**Use for Manual Fixes**:

```bash
# Agent's code has small issue, fix manually
cd .automaker/worktrees/{featureId}
# Edit files
git add .
git commit -m "fix: minor adjustment"
# Approve feature
```

**Delete After Merge**:

```bash
# After merging to development
git worktree remove .automaker/worktrees/{featureId}
```

#### ❌ DON'T

**Don't Commit Secrets**:

```bash
# Never commit .env or credentials in worktree
```

**Don't Create Manual Worktrees**:

```bash
# Let Automaker manage worktrees
# Don't create your own in .automaker/worktrees/
```

**Don't Leave Stale Worktrees**:

```bash
# Clean up old worktrees periodically
git worktree prune
```

### Inspecting Worktree Changes

**View Diff**:

```bash
cd .automaker/worktrees/{featureId}
git diff master
```

**Run Tests**:

```bash
cd .automaker/worktrees/{featureId}
npm test
```

**Start Dev Server**:

```bash
cd .automaker/worktrees/{featureId}
npm run dev
# Test feature in browser
```

## Code Review Best Practices

### What to Review

#### 1. Correctness

✅ **Check**:

- Does it meet all acceptance criteria?
- Edge cases handled?
- Error handling complete?
- Input validation present?

#### 2. Code Quality

✅ **Check**:

- Follows project coding standards?
- Functions are focused (single responsibility)?
- No code duplication?
- Proper TypeScript types?
- Comments where needed?

#### 3. Tests

✅ **Check**:

- Unit tests for new logic?
- Integration tests for APIs?
- E2E tests for critical flows?
- Tests actually pass?

#### 4. Security

✅ **Check**:

- No hardcoded secrets?
- Input sanitized?
- SQL injection prevented?
- XSS vulnerabilities addressed?
- Authentication/authorization correct?

#### 5. Performance

✅ **Check**:

- No N+1 queries?
- Efficient algorithms?
- Proper caching where beneficial?
- No memory leaks?

### Review Checklist

```markdown
## Code Review Checklist

### Functionality

- [ ] Meets all acceptance criteria
- [ ] Edge cases handled
- [ ] Error handling complete

### Code Quality

- [ ] Follows coding standards
- [ ] No code duplication
- [ ] Proper TypeScript types
- [ ] Functions focused and clear

### Tests

- [ ] Unit tests present
- [ ] Integration tests for APIs
- [ ] All tests pass

### Security

- [ ] No secrets in code
- [ ] Input validation
- [ ] No injection vulnerabilities

### Performance

- [ ] Efficient queries
- [ ] Appropriate caching
- [ ] No obvious bottlenecks

### Documentation

- [ ] Code comments where needed
- [ ] API docs updated
- [ ] README updated if needed
```

## Workflow Optimization

### Parallel Execution

**Identify Independent Features**:

```
✅ Can execute in parallel:
- Feature A: Add User API
- Feature B: Add Product API
(No overlap, different domains)

❌ Must execute sequentially:
- Feature A: Add User model
- Feature B: Add User API endpoint
(B depends on A)
```

**Set Appropriate Concurrency**:

```typescript
// Settings → Defaults → Max Concurrency
maxConcurrency: 3; // Run up to 3 features at once
```

### Batch Similar Work

**Group by Type**:

```
Batch 1 (Bug Fixes): Use Haiku, Skip mode
Batch 2 (Features): Use Sonnet, Spec mode
Batch 3 (Refactors): Use Opus, Spec mode
```

**Process Batches**:

1. Create all features in batch
2. Configure consistently
3. Execute in parallel
4. Review as group

### Iterative Refinement

**Start Simple**:

1. Create basic feature (MVP)
2. Execute and review
3. Create enhancement features
4. Iterate based on learnings

**Example**:

```
Feature 1: "Add basic user registration" (MVP)
→ Review, learn what agent struggled with
Feature 2: "Add email verification to registration" (Enhancement)
→ Better description based on Feature 1 learnings
Feature 3: "Add password strength validation" (Enhancement)
→ Refined requirements
```

## Anti-Patterns to Avoid

### 1. Mega Features

❌ **Don't**:

```markdown
Title: "Complete user management system"

Requirements:

- User registration
- Email verification
- Password reset
- Profile management
- Role-based access control
- Admin panel
- Audit logging
- 2FA
```

✅ **Do**: Break into 8 focused features

### 2. Vague Descriptions

❌ **Don't**:

```markdown
Make it better
Fix the thing
Add some validation
```

✅ **Do**: Be specific with measurable criteria

### 3. Implementation Prescription

❌ **Don't**:

```markdown
Use bcrypt with 12 rounds, store in PostgreSQL users table,
create a UserService class with a hashPassword method...
```

✅ **Do**: Describe what, let agent choose how:

```markdown
Securely hash passwords before storing in database.
Follow industry best practices for password hashing.
```

### 4. Ignoring Failures

❌ **Don't**: Approve features with failing tests

✅ **Do**:

- Request changes if tests fail
- Verify fix before approving
- Only approve when fully working

### 5. Context Overload

❌ **Don't**: 50 context files, 10MB total

✅ **Do**: 10-15 essential files, ~2MB total

## Related Documentation

- [Planning Modes](planning-modes.md) - Choosing the right mode
- [Getting Started](getting-started.md) - Setup and first feature
- [Configuration](configuration.md) - Settings reference
- [Feature Lifecycle](../../ux/user-flows/feature-lifecycle.md) - Complete workflow

## Sources

- Domain model documentation
- Feature schema documentation
- Community best practices
- Automaker development experience
