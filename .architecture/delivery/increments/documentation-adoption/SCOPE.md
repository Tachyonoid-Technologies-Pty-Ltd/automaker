# Increment Scope: Documentation Adoption

## User Story

**As a** developer or contributor to the Automaker project,
**I want** comprehensive KFID-structured documentation of the system architecture, domain model, APIs, workflows, and usage patterns,
**So that** I can understand how Automaker works, extend features effectively, maintain code quality, and onboard new team members quickly.

## Acceptance Criteria

### Must Have (P1)

- [x] KFID structure created (.architecture/ folders)
- [x] MANIFEST.md with complete technology stack
- [x] STATUS.md tracking adoption progress
- [x] All folder _index.md files created
- [ ] Architecture overview document
- [ ] Domain model documentation
- [ ] C4 Context diagram
- [ ] C4 Container diagram
- [ ] API contracts for major endpoints
- [ ] WebSocket event specifications
- [ ] User flow diagrams for core workflows
- [ ] Data schema documentation (feature.json, settings.json)
- [ ] Usage guide for getting started

### Should Have (P2)

- [ ] C4 Component diagrams (UI and Server)
- [ ] Complete API endpoint documentation
- [ ] Architectural Decision Records (ADRs)
- [ ] Business rules documentation
- [ ] State machine diagrams (Feature lifecycle, Agent states)
- [ ] Complete keyboard shortcut reference
- [ ] Theme system documentation
- [ ] Testing strategy documentation
- [ ] Docker deployment guide
- [ ] Development workflow guide

### Could Have (P3)

- [ ] C4 Code diagrams
- [ ] Sequence diagrams for key workflows
- [ ] Performance optimization guide
- [ ] Security best practices guide
- [ ] Troubleshooting guide
- [ ] Extension/plugin development guide
- [ ] Migration guides for major versions

## Scope Boundaries

### In Scope

✅ **Architecture Documentation**
- System architecture overview
- Monorepo structure
- Frontend architecture (React + Vite + Electron)
- Backend architecture (Express + WebSocket)
- Shared packages architecture
- Event-driven architecture patterns
- Git worktree isolation pattern

✅ **Domain Documentation**
- Core entities (Feature, Agent, Worktree, Session, Profile, Project)
- Business rules and constraints
- Feature lifecycle states
- Planning modes and thinking levels
- Dependency management

✅ **API Documentation**
- REST API endpoints (/features, /agent, /worktree, etc.)
- WebSocket event specifications
- Request/response schemas
- Authentication mechanisms

✅ **UX Documentation**
- All views (Board, Agent, Spec, Context, Settings, Terminal, Graph, etc.)
- User flows (feature creation, execution, approval)
- Keyboard shortcuts
- Theme system

✅ **Data Design**
- File-based storage architecture
- Feature JSON schema
- Settings JSON schema
- Context file system
- Worktree metadata

✅ **Usage Guides**
- Getting started
- Creating and executing features
- Using planning modes
- Managing dependencies
- Agent profiles
- Terminal usage
- Deployment (Electron, Web, Docker)

### Out of Scope

❌ **Code Implementation**
- No code changes (documentation only)
- No refactoring or bug fixes
- No new features

❌ **Marketing/Sales Content**
- No marketing documentation
- No sales collateral
- Focus is technical documentation

❌ **End-User Tutorials**
- Not creating video tutorials
- Not creating interactive demos
- Written documentation only

❌ **API Client Libraries**
- Not creating SDK wrappers
- Not creating client libraries
- API documentation only

## Increment Type

- **Type**: Documentation / Infrastructure
- **Complexity Tier**: Large
- **Is Kernel**: No (existing project adoption)

## Target Audience

1. **New Contributors**: Developers joining the project who need to understand the architecture
2. **Existing Maintainers**: Core team members who need reference documentation
3. **Extension Developers**: Developers wanting to extend Automaker with custom providers or views
4. **DevOps Engineers**: Teams deploying Automaker in production
5. **Future Self**: Documentation for when returning to the codebase after time away

## Dependencies

None - this is a documentation increment with no dependencies on other work.

## Success Metrics

- **Documentation Completeness**: 90%+ of expected documents created
- **Accuracy**: All documentation verified against actual codebase
- **Clarity**: Documentation understandable by target audiences
- **Maintainability**: Documentation structure supports future updates
- **Compliance**: KFID framework fully adopted

## Constraints

- **No Code Changes**: Documentation only, no implementation changes
- **Code as Truth**: All documentation must accurately reflect existing code
- **Time Budget**: Complete within reasonable timeframe (estimate: 2-3 sessions)

## Out of Scope Scenarios

- Documenting undocumented future features
- Creating documentation for experimental/deprecated code
- Documenting third-party dependencies in detail (link to their docs instead)
- Creating comprehensive API examples (basic examples only)

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Code changes during documentation | Medium | Branch from stable commit, note version |
| Documentation becomes outdated | High | Include "last verified" dates, link to code |
| Too much detail (analysis paralysis) | Medium | Focus on P1 must-haves first, P2/P3 as time allows |
| Missing domain knowledge | Medium | Mark as [NEEDS MANUAL REVIEW] for expert input |

## Notes

- This is a **KFID adoption** scenario for an existing project (v0.13.0)
- Code is source of truth - documentation derived from code analysis
- Generated documentation marked with `[GENERATED BY ADOPTION]`
- Items requiring expert knowledge marked with `[NEEDS MANUAL REVIEW]`
- All existing documentation (README.md, CLAUDE.md, docs/) preserved and referenced
