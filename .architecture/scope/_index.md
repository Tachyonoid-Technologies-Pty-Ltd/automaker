# Scope

Documentation defining **what** Automaker is and **what** it should accomplish.

## Purpose

This folder contains the problem statement, goals, requirements, and boundaries that define the scope of the Automaker autonomous AI development studio.

## Contents

| File                                               | Description                                                                 | Status        |
| -------------------------------------------------- | --------------------------------------------------------------------------- | ------------- |
| [guides/](guides/)                                 | Usage guides (getting started, best practices, deployment, troubleshooting) | ✅            |
| [problem-statement.md](problem-statement.md)       | The problem Automaker solves                                                | To be created |
| [goals-and-objectives.md](goals-and-objectives.md) | Primary objectives and success criteria                                     | To be created |
| [user-stories/](user-stories/)                     | User stories for all personas                                               | To be created |
| [requirements/](requirements/)                     | Functional and non-functional requirements                                  | To be created |
| [scope-boundaries.md](scope-boundaries.md)         | What's in scope vs out of scope                                             | To be created |

## Overview

Automaker addresses the challenge of manual code writing by enabling developers to orchestrate AI agents that autonomously implement features. The scope includes:

- **Feature Management**: Kanban-based workflow for managing feature lifecycle
- **AI Agent Execution**: Claude Agent SDK integration with real-time streaming
- **Git Safety**: Worktree isolation to protect master branch during AI operations
- **Plan Approval**: Optional human review of AI-generated implementation plans
- **Multi-Agent Coordination**: Parallel agent execution for complex features
- **Context Management**: Automatic injection of project documentation into agent prompts
- **Cross-Platform**: Desktop app (Electron) and web app deployment

## Key Stakeholders

- **Primary Users**: Software developers and engineering teams
- **Use Cases**: Feature development, code generation, architectural implementation
- **Target Projects**: Any software project using git version control

## Sources

- README.md
- CLAUDE.md
- Project requirements gathered from codebase analysis
