# Architectural Decision Records

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis + reverse-engineering -->
<!-- Status: generated -->

## Overview

This folder contains Architectural Decision Records (ADRs) documenting significant architectural choices made in the Automaker project. Each ADR captures the context, decision, and consequences of a key architectural choice.

## ADR Index

| ADR | Title | Status | Date |
|-----|-------|--------|------|
| [ADR-001](ADR-001-event-driven-architecture.md) | Event-Driven Architecture with WebSocket | Accepted | 2026-01-25 |
| [ADR-002](ADR-002-git-worktree-isolation.md) | Git Worktree Isolation for Feature Safety | Accepted | 2026-01-25 |
| [ADR-003](ADR-003-file-based-storage.md) | File-Based Storage (No Database) | Accepted | 2026-01-25 |
| [ADR-004](ADR-004-monorepo-structure.md) | Monorepo with npm Workspaces | Accepted | 2026-01-25 |
| [ADR-005](ADR-005-provider-pattern-ai.md) | Provider Pattern for AI Abstraction | Accepted | 2026-01-25 |
| [ADR-006](ADR-006-claude-agent-sdk.md) | Claude Agent SDK for AI Execution | Accepted | 2026-01-25 |
| [ADR-007](ADR-007-planning-modes.md) | Four-Tier Planning Modes | Accepted | 2026-01-25 |

## ADR Template

All ADRs follow this structure:

```markdown
# ADR-XXX: [Title]

## Status

[Proposed | Accepted | Deprecated | Superseded by ADR-YYY]

## Context

[What is the issue we're seeing that is motivating this decision or change?]

## Decision

[What is the change that we're proposing and/or doing?]

## Consequences

### Positive

- [What becomes easier?]

### Negative

- [What becomes harder?]

### Neutral

- [What stays the same or requires ongoing attention?]

## Alternatives Considered

- [Alternative 1]: [Why not chosen]
- [Alternative 2]: [Why not chosen]

## References

- [Link to relevant code, docs, or external resources]
```

## How to Use ADRs

### When to Create an ADR

Create an ADR when making decisions about:
- Architecture patterns and styles
- Technology choices (frameworks, libraries, tools)
- Data storage and persistence strategies
- Integration patterns with external systems
- Security and authentication approaches
- Significant design patterns
- Development workflow changes

### When NOT to Create an ADR

Do not create ADRs for:
- Implementation details (use code comments)
- Bug fixes (use commit messages)
- Refactoring (unless it changes architecture)
- Configuration changes (use configuration docs)
- Routine feature additions (use feature specs)

## ADR Lifecycle

```
Proposed → Accepted → [Deprecated | Superseded]
```

- **Proposed**: Decision under consideration
- **Accepted**: Decision adopted and implemented
- **Deprecated**: Decision no longer recommended but code may still use it
- **Superseded**: Decision replaced by a newer ADR

## Related Documentation

- [Architecture Overview](../architecture-overview.md) - Overall system architecture
- [C4 Diagrams](../c4/) - Visual architecture representations
- [Data Design](../data/) - Data schemas and storage details

## Sources

- Code analysis of `apps/`, `libs/`, and project structure
- Package.json dependencies and scripts
- Existing documentation (README.md, CLAUDE.md)
- Git history and commit patterns
