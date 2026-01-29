# Design

Documentation of **how** Automaker is architected and structured.

## Purpose

This folder contains architecture diagrams, data schemas, design decisions, and technical specifications that define the implementation approach.

## Contents

| Folder/File                                          | Description                                                    | Status        |
| ---------------------------------------------------- | -------------------------------------------------------------- | ------------- |
| [c4/](c4/)                                           | C4 architecture diagrams (Context, Container, Component, Code) | To be created |
| [data/](data/)                                       | Data schemas and storage design                                | ✅            |
| [decisions/](decisions/)                             | Architectural Decision Records (ADRs)                          | To be created |
| [architecture-overview.md](architecture-overview.md) | High-level architecture summary                                | ✅            |
| [tech-stack.md](tech-stack.md)                       | Technology stack rationale                                     | To be created |
| [patterns.md](patterns.md)                           | Key architectural patterns in use                              | To be created |

## Architecture Overview

### System Architecture

**Monorepo Structure**:

- `apps/ui` - Frontend (React + Vite + Electron)
- `apps/server` - Backend (Express + WebSocket)
- `libs/` - 7 shared packages with dependency hierarchy

**Communication Patterns**:

- REST API for CRUD operations
- WebSocket for real-time event streaming
- Event-driven architecture throughout

### Key Architectural Patterns

1. **Event-Driven Architecture**
   - All server operations emit events
   - Events stream to frontend via WebSocket
   - Enables real-time UI updates

2. **Service-Oriented Backend**
   - AgentService, AutoModeService, FeatureLoader, TerminalService
   - Clear separation of concerns
   - Provider pattern for AI integration

3. **Git Worktree Isolation**
   - Each feature in isolated worktree
   - Protects master branch from AI changes
   - Managed via @automaker/git-utils

4. **File-Based Storage**
   - No database required
   - Features as JSON files
   - Context files as markdown

5. **Provider Pattern**
   - Abstraction for AI providers
   - Currently: Claude Agent SDK
   - Future: other AI providers

### Technology Decisions

- **React 19**: Modern hooks, functional components
- **Vite 7**: Fast dev server, HMR
- **Electron 39**: Cross-platform desktop
- **Express 5**: Mature HTTP server
- **Zustand 5**: Simple state management
- **TanStack Router**: Type-safe routing
- **Tailwind CSS 4**: Utility-first styling

## Folder Contents

### c4/

C4 model architecture diagrams:

- **context.md** - System context diagram
- **container.md** - Container diagram (apps, packages)
- **component-ui.md** - UI component diagram
- **component-server.md** - Server component diagram
- **code.md** - Key code-level details

### data/

Data design and schemas:

- **\_index.md** - Data folder overview
- **storage-architecture.md** - Complete file system organization, storage hierarchy, backup strategy
- **feature-schema.md** - Feature JSON structure, field reference, validation rules
- **settings-schema.md** - Global and project settings, credentials, keyboard shortcuts
- **session-schema.md** - Agent session structure, message types, session lifecycle

### decisions/

Architectural Decision Records (ADRs):

- ADRs documenting key technical choices
- Format: decision, context, consequences

## Sources

- apps/ui/src/
- apps/server/src/
- libs/ packages
- README.md Architecture section
- CLAUDE.md
