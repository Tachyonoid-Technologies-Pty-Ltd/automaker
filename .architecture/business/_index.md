# Business

Documentation of the **domain model**, **business rules**, and **workflows** that govern Automaker's operation.

## Purpose

This folder contains the business logic, domain entities, rules, and workflows that define how Automaker functions as an autonomous AI development studio.

## Contents

| File | Description | Status |
|------|-------------|--------|
| [domain-model.md](domain-model.md) | Core domain entities and relationships | To be created |
| [glossary.md](glossary.md) | Domain terminology and definitions | To be created |
| [business-rules.md](business-rules.md) | Rules governing feature lifecycle and agent execution | To be created |
| [workflows/](workflows/) | Key business workflows (feature lifecycle, agent execution, etc.) | To be created |
| [state-machines/](state-machines/) | Feature states, agent states, execution states | To be created |

## Core Domain Concepts

### Primary Entities

- **Feature**: A unit of work to be implemented by an AI agent
- **Agent**: Claude-powered AI that executes features autonomously
- **Worktree**: Isolated git branch where agent makes changes
- **Project**: A software codebase that Automaker manages
- **Profile**: Custom agent configuration (model, prompts, settings)
- **Session**: Persistent chat conversation with an agent
- **Context File**: Documentation automatically injected into agent prompts

### Feature Lifecycle States

1. **Backlog**: Feature defined, not yet started
2. **In Progress**: Agent actively implementing
3. **Waiting Approval**: Implementation complete, awaiting human review
4. **Verified**: Approved and integrated
5. **Cancelled**: Feature cancelled before completion

### Planning Modes

- **Skip**: Direct implementation without plan
- **Lite**: Quick plan generation
- **Spec**: Task breakdown with multi-agent execution
- **Full**: Phased execution with detailed planning

### Thinking Levels

- **None**: Standard processing
- **Medium**: Enhanced reasoning
- **Deep**: Complex problem-solving
- **Ultra**: Maximum cognitive effort

## Business Rules

1. Each feature executes in isolated git worktree
2. Features can block other features via dependencies
3. Maximum concurrent executions configurable (default: 3)
4. Plan approval required when planning mode is spec or full
5. Context files automatically loaded into all agent prompts
6. Agent sessions persist across application restarts

## Sources

- apps/server/src/services/
- apps/server/src/lib/
- @automaker/types package
- Feature implementation analysis
