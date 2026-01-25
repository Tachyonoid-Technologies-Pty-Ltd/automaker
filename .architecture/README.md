# Automaker Architecture Documentation

**Version**: 0.13.0
**Last Updated**: 2026-01-25
**Status**: In Progress (Documentation Adoption)

## Overview

This directory contains comprehensive KFID-structured documentation for the Automaker autonomous AI development studio. Documentation follows the KFID (Kernel-First Incremental Delivery) framework with clear separation of concerns across multiple folders.

## Navigation

| Folder | Purpose | Key Documents |
|--------|---------|---------------|
| [**scope/**](scope/) | What we're building | Problem statement, goals, requirements, user stories |
| [**business/**](business/) | Domain model & rules | Entities, workflows, business rules, glossary |
| [**design/**](design/) | How it's architected | C4 diagrams, architecture, data schemas, ADRs |
| [**ux/**](ux/) | User experience | User flows, views, keyboard shortcuts, themes |
| [**integration/**](integration/) | External systems | API contracts, WebSocket events, integrations |
| [**delivery/**](delivery/) | Progress tracking | Increments, backlog, roadmap, release notes |
| [**verification/**](verification/) | Quality assurance | Test plans, reviews, audits, session reports |

## Quick Start

### For New Contributors

1. **Start Here**: [MANIFEST.md](MANIFEST.md) - Project identity and tech stack
2. **Then Read**: [design/architecture-overview.md](design/architecture-overview.md) - System architecture
3. **Understand**: [business/domain-model.md](business/domain-model.md) - Core entities
4. **Reference**: [business/glossary.md](business/glossary.md) - Terminology

### For Developers

1. **Architecture**: [design/architecture-overview.md](design/architecture-overview.md)
2. **Monorepo Structure**: See Architecture Overview → Monorepo Structure
3. **API Contracts**: [integration/api-contracts/](integration/api-contracts/)
4. **Development Workflow**: [delivery/roadmap.md](delivery/roadmap.md) (when created)

### For DevOps/Deployment

1. **Architecture**: [design/architecture-overview.md](design/architecture-overview.md)
2. **Environment Variables**: [MANIFEST.md](MANIFEST.md) → Project Conventions
3. **Docker Deployment**: See README.md in project root
4. **Security**: [design/architecture-overview.md](design/architecture-overview.md) → Security Architecture

## Core Documentation

### Project Identity

- [**MANIFEST.md**](MANIFEST.md) - Project identity, technology stack, conventions
- [**STATUS.md**](STATUS.md) - Current state, active increment, progress

### Architecture

- [**Architecture Overview**](design/architecture-overview.md) - Complete system architecture
- [**C4 Diagrams**](design/c4/) - Context, Container, Component, Code diagrams (TBD)
- [**Data Design**](design/data/) - Storage schemas and data model (TBD)
- [**Decisions**](design/decisions/) - Architectural Decision Records (TBD)

### Domain

- [**Domain Model**](business/domain-model.md) - Core entities and relationships
- [**Glossary**](business/glossary.md) - Domain terminology
- [**Business Rules**](business/business-rules.md) - Rules and constraints (TBD)
- [**Workflows**](business/workflows/) - Process flows (TBD)

## Documentation Status

**Current Phase**: Analysis → Reconciliation
**Completion**: ~20%
**Active Increment**: [documentation-adoption](delivery/increments/documentation-adoption/)

### Completed ✅

- KFID structure initialization
- Project manifest and status
- All folder index files
- Architecture overview
- Domain model
- Glossary

### In Progress 🔄

- API contract documentation
- C4 diagrams
- User flows
- Data schemas

### Pending ⏳

- Complete API endpoints
- WebSocket event specs
- ADRs (Architectural Decision Records)
- Business rules
- State machines
- Test plan
- Usage guides

## KFID Framework

This documentation follows the KFID (Kernel-First Incremental Delivery) framework:

**Prime Directives**:
1. **NO ASSUMPTIONS** - If information is not explicitly provided, ASK
2. **KNOWLEDGE-BASE AUTHORITY** - Knowledge-base is authoritative source for standards
3. **FACTUAL VERIFICATION** - Only state facts that are documented or confirmed
4. **ASK, DON'T INFER** - When facing gaps, present clarification required

**Structure**:
- **Separation of Concerns** - Each folder has specific purpose
- **Code as Truth** - Documentation derived from code analysis
- **Traceability** - All docs marked with source and status
- **Continuous Updates** - Documentation evolves with code

## Contributing to Documentation

### Adding New Documentation

1. **Determine Folder** using Separation of Concerns:
   - Problem/goals/requirements → `scope/`
   - Domain rules/workflows → `business/`
   - Architecture/design → `design/`
   - User experience → `ux/`
   - External systems → `integration/`
   - Progress/backlog → `delivery/`
   - Testing/reviews → `verification/`

2. **Check Folder Index** - Read `_index.md` to understand existing content

3. **Create Document** - Use templates where available

4. **Mark Source**:
   ```markdown
   <!-- KFID ADOPTION: YYYY-MM-DD -->
   <!-- Source: code-analysis | existing-doc | manual -->
   <!-- Status: generated | verified | needs-review -->
   ```

5. **Update Index** - Add to folder's `_index.md`

### Updating Existing Documentation

1. **Verify Currency** - Check "Last Updated" date
2. **Update Content** - Make changes
3. **Update Metadata** - Change "Last Updated" date
4. **Note Changes** - Add note in document or PROGRESS.md

## Maintenance

### Version Correlation

Documentation is versioned with the codebase. Current:
- **Code Version**: 0.13.0
- **Docs Version**: 0.13.0-adoption (in progress)

### Review Schedule

- **On Each Release**: Update affected documentation
- **Quarterly**: Full documentation audit
- **On Major Version**: Comprehensive review

### Ownership

- **Core Team**: Maintains architecture and design docs
- **Contributors**: Can propose updates via PR
- **Documentation Lead**: Reviews and approves changes

## Related Resources

### External Documentation

- [**Project README**](../README.md) - Getting started, features, quick start
- [**CLAUDE.md**](../CLAUDE.md) - Claude Code integration guide
- [**CONTRIBUTING.md**](../CONTRIBUTING.md) - Contribution guidelines
- [**docs/**](../docs/) - Additional developer documentation

### Knowledge Base

Automaker follows standards from the Tachyonoid knowledge-base:
- Architecture patterns
- Framework best practices
- Code quality standards
- Testing strategies

See [MANIFEST.md](MANIFEST.md) → Knowledge-Base Binding for specific mappings.

## Support

Questions about the architecture or documentation:

1. **Check Glossary**: [business/glossary.md](business/glossary.md)
2. **Search Docs**: Use file search in `.architecture/`
3. **Ask Community**: [Discord](https://discord.gg/jjem7aEDKU)
4. **File Issue**: [GitHub Issues](https://github.com/AutoMaker-Org/automaker/issues)

## License

See [LICENSE](../LICENSE) in project root.

---

**Generated by**: KFID Documentation Adoption
**Branch**: docs/comprehensive-documentation
**Last Session**: 2026-01-25
