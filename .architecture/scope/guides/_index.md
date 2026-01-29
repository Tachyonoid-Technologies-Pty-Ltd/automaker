# Usage Guides

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: comprehensive documentation -->
<!-- Status: generated -->

## Overview

Comprehensive guides for using Automaker effectively, from initial setup to advanced workflows and production deployment.

## Contents

| Guide                                    | Description                                        | Audience               |
| ---------------------------------------- | -------------------------------------------------- | ---------------------- |
| [getting-started.md](getting-started.md) | Installation, setup, and first feature             | New users              |
| [planning-modes.md](planning-modes.md)   | Understanding skip, lite, spec, full modes         | All users              |
| [best-practices.md](best-practices.md)   | Feature descriptions, context files, workflow tips | All users              |
| [deployment.md](deployment.md)           | Web, Electron, Docker deployment options           | DevOps, advanced users |
| [troubleshooting.md](troubleshooting.md) | Common issues and solutions                        | All users              |

## Quick Navigation

### For New Users

Start here:

1. [Getting Started](getting-started.md) - Setup and first feature
2. [Planning Modes](planning-modes.md) - Choose the right mode
3. [Best Practices](best-practices.md) - Write effective features

### For Experienced Users

Advanced topics:

- [Best Practices - Model Selection](best-practices.md#model-selection) - Choosing Haiku/Sonnet/Opus
- [Best Practices - Dependency Management](best-practices.md#dependency-management) - Feature dependencies
- [Planning Modes - Full Mode](planning-modes.md#full-mode) - Multi-agent execution

### For Administrators

Deployment and operations:

- [Deployment Guide](deployment.md) - Production deployment
- [Troubleshooting](troubleshooting.md) - Diagnostic procedures

## Guide Summaries

### Getting Started

**Covers**:

- Prerequisites and installation
- First-time setup and authentication
- Creating first project
- Creating and executing first feature
- Reviewing and approving changes
- Merging to development branch

**Time to Complete**: ~30 minutes

**Outcomes**:

- Automaker installed and running
- First feature successfully executed
- Understanding of basic workflow

### Planning Modes

**Covers**:

- Four planning modes: skip, lite, spec, full
- When to use each mode
- Plan approval workflow
- Multi-agent execution (full mode)
- Performance considerations

**Time to Read**: ~15 minutes

**Key Takeaways**:

- Skip: Simple, well-defined tasks
- Lite: Moderate complexity
- Spec: Complex features with plan review
- Full: Large features with parallel execution

### Best Practices

**Covers**:

- Writing effective feature descriptions (STAR framework)
- Context file strategies
- Model selection (Haiku, Sonnet, Opus)
- Dependency management
- Worktree management
- Code review best practices
- Workflow optimization
- Anti-patterns to avoid

**Time to Read**: ~30 minutes

**Key Takeaways**:

- Use STAR framework for descriptions
- Keep context files concise and updated
- Sonnet is recommended default model
- Review code thoroughly before approving

### Deployment

**Covers**:

- Web browser deployment (Nginx, Apache, PM2, systemd)
- Electron desktop builds (macOS, Windows, Linux)
- Docker containerization
- Security considerations (HTTPS, API keys, firewalls)
- Backup strategies
- Monitoring and health checks
- Scaling considerations

**Time to Complete**: ~1-2 hours (depending on deployment target)

**Deployment Modes**:

- Development: `npm run dev:web` or `npm run dev:electron`
- Production Web: Nginx/Apache + PM2/systemd
- Production Desktop: Platform-specific installers
- Container: Docker or Docker Compose

### Troubleshooting

**Covers**:

- Authentication issues (API keys, rate limits)
- Git and worktree issues (creation fails, permissions)
- Server and connection issues (port conflicts, WebSocket)
- Feature execution issues (stuck, not following instructions)
- UI and frontend issues (not loading, shortcuts, themes)
- Build and installation issues (npm, TypeScript, Electron)
- Data and storage issues (settings not persisting)
- Performance issues (slow UI, slow agents)

**Use When**:

- Encountering errors or unexpected behavior
- Features not working as expected
- Performance problems

## Learning Paths

### Beginner Path

1. **Week 1**: Setup and Basics
   - [Getting Started](getting-started.md) - Full guide
   - Create 3-5 simple features using Skip mode
   - Explore the UI (Board, Agent, Settings)

2. **Week 2**: Planning and Best Practices
   - [Planning Modes](planning-modes.md) - All modes
   - [Best Practices - Feature Descriptions](best-practices.md#writing-effective-feature-descriptions)
   - Try Spec mode with plan approval
   - Add context files to project

3. **Week 3**: Advanced Features
   - [Best Practices - Model Selection](best-practices.md#model-selection)
   - [Best Practices - Dependencies](best-practices.md#dependency-management)
   - Try Full mode with multi-agent execution
   - Optimize workflow with keyboard shortcuts

### DevOps Path

1. **Setup**:
   - [Getting Started - Installation](getting-started.md#installation)
   - [Deployment - Docker](deployment.md#docker-deployment)

2. **Production Deployment**:
   - [Deployment - Web Browser](deployment.md#web-browser-deployment)
   - [Deployment - Security](deployment.md#security-considerations)
   - [Deployment - Monitoring](deployment.md#monitoring)

3. **Maintenance**:
   - [Deployment - Backup Strategy](deployment.md#backup-strategy)
   - [Troubleshooting](troubleshooting.md) - Common issues

### Power User Path

1. **Optimization**:
   - [Best Practices - Workflow Optimization](best-practices.md#workflow-optimization)
   - [Planning Modes - Full Mode](planning-modes.md#full-mode)
   - [Best Practices - Context Files](best-practices.md#context-files-strategy)

2. **Advanced Workflows**:
   - Parallel feature execution
   - Multi-agent task delegation
   - Phase-specific model configuration
   - Custom keyboard shortcuts

3. **Customization**:
   - Theme customization
   - Phase model configuration
   - Context file library development

## Common Workflows

### Creating a Simple Feature

1. Read: [Getting Started - Create Your First Feature](getting-started.md#create-your-first-feature)
2. Mode: Skip
3. Model: Haiku or Sonnet
4. Time: 5-10 minutes

### Creating a Complex Feature

1. Read: [Planning Modes - Spec Mode](planning-modes.md#spec-mode)
2. Read: [Best Practices - Feature Descriptions](best-practices.md#writing-effective-feature-descriptions)
3. Mode: Spec with plan approval
4. Model: Sonnet or Opus
5. Thinking Level: medium or high
6. Time: 30-60 minutes

### Setting Up for Production

1. Read: [Deployment Guide](deployment.md) - Full guide
2. Choose deployment mode (Web, Electron, Docker)
3. Configure security (HTTPS, API keys)
4. Set up backups
5. Configure monitoring
6. Time: 2-4 hours

### Troubleshooting an Issue

1. Identify symptom
2. Check: [Troubleshooting - Quick Diagnostics](troubleshooting.md#quick-diagnostics)
3. Find relevant section (Authentication, Git, Server, etc.)
4. Follow diagnosis and solution steps
5. Time: 5-30 minutes

## Frequently Asked Questions

### Which planning mode should I use?

See: [Planning Modes - Choosing the Right Mode](planning-modes.md#choosing-the-right-mode)

**Quick Answer**:

- **Skip**: Simple features (1-2 files)
- **Lite**: Moderate features (3-5 files)
- **Spec**: Complex features (5-10 files)
- **Full**: Large features (10+ files, parallelizable)

### Which AI model should I choose?

See: [Best Practices - Model Selection](best-practices.md#model-selection)

**Quick Answer**:

- **Haiku**: Simple tasks, fast, economical
- **Sonnet**: Most features, balanced (recommended default)
- **Opus**: Complex features, critical code

### How do I deploy to production?

See: [Deployment Guide](deployment.md)

**Quick Answer**:

- Web: Nginx + PM2 or systemd
- Desktop: Build with electron-builder
- Container: Docker Compose

### Why is my feature stuck?

See: [Troubleshooting - Feature Stuck in Progress](troubleshooting.md#feature-stuck-in-in-progress)

**Common Causes**:

- Network issues
- API rate limits
- Long-running task (be patient)

### How do I write better feature descriptions?

See: [Best Practices - Writing Effective Feature Descriptions](best-practices.md#writing-effective-feature-descriptions)

**Use STAR Framework**:

- **S**ituation: Why needed?
- **T**ask: What to build?
- **A**cceptance: How to verify?
- **R**eferences: Supporting materials?

## Related Documentation

### Architecture and Design

- [Architecture Overview](../../design/architecture-overview.md) - System architecture
- [Feature Lifecycle](../../ux/user-flows/feature-lifecycle.md) - Complete workflow
- [API Contracts](../../integration/api-contracts/) - API documentation

### Reference

- [Views Overview](../../ux/views-overview.md) - UI reference
- [Keyboard Shortcuts](../../ux/keyboard-shortcuts.md) - Shortcut reference
- [Themes](../../ux/themes.md) - Theme catalog

### Technical

- [Feature Schema](../../design/data/feature-schema.md) - Data structure
- [Settings Schema](../../design/data/settings-schema.md) - Configuration
- [Storage Architecture](../../design/data/storage-architecture.md) - File organization

## Contributing to Guides

Found an issue or want to improve these guides?

1. Report issue: GitHub Issues
2. Suggest improvement: GitHub Discussions
3. Submit PR: Fork, edit, submit pull request

**What to Include**:

- Clear, step-by-step instructions
- Code examples where helpful
- Screenshots for UI guidance
- Common pitfalls and solutions

## Sources

- CLAUDE.md (Quick start, common commands)
- README.md (Installation, architecture)
- User feedback and common questions
- Code analysis and testing
- Domain model and API documentation
