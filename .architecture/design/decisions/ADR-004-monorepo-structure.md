# ADR-004: Monorepo with npm Workspaces

## Status

Accepted

## Context

Automaker consists of multiple packages with dependencies between them:
- **UI Application** (`apps/ui`) - React frontend
- **Server Application** (`apps/server`) - Express backend
- **Shared Libraries** (`libs/`) - 7 reusable packages

**Requirements**:
- **Code Sharing**: UI and Server share types and utilities
- **Atomic Commits**: Changes across packages committed together
- **Consistent Versioning**: All packages use compatible versions
- **Simple Publishing**: Easy to build and publish packages
- **Local Development**: Test local packages without publishing to npm
- **Type Safety**: Shared TypeScript types across packages

**Typical Approaches**:
- **Multi-Repos**: Separate git repositories for each package
- **Monorepo with Build Tool**: Lerna, Nx, Turborepo
- **Monorepo with npm Workspaces**: Native npm workspaces (no external tools)

## Decision

Use **npm Workspaces** for monorepo management (no external monorepo tools).

**Repository Structure**:
```
automaker/
├── package.json           # Root package.json (workspaces config)
├── apps/
│   ├── ui/               # React application
│   │   └── package.json
│   └── server/           # Express server
│       └── package.json
└── libs/
    ├── types/            # @automaker/types (no dependencies)
    ├── utils/            # @automaker/utils
    ├── prompts/          # @automaker/prompts
    ├── platform/         # @automaker/platform
    ├── model-resolver/   # @automaker/model-resolver
    ├── dependency-resolver/ # @automaker/dependency-resolver
    └── git-utils/        # @automaker/git-utils
        └── package.json
```

**Root package.json**:
```json
{
  "name": "automaker",
  "workspaces": [
    "apps/*",
    "libs/*"
  ],
  "scripts": {
    "build": "npm run build:packages && npm run build",
    "build:packages": "npm run build --workspaces --if-present",
    "dev": "npm run dev --workspaces --if-present"
  }
}
```

**Package Dependency Chain**:
```
@automaker/types (foundation, no dependencies)
    ↓
@automaker/utils, @automaker/prompts, @automaker/platform,
@automaker/model-resolver, @automaker/dependency-resolver
    ↓
@automaker/git-utils (depends on types, utils, platform)
    ↓
@automaker/server, @automaker/ui
```

## Consequences

### Positive

- **Zero Configuration**: npm workspaces built into npm (v7+), no external tools
- **Local Linking**: Packages reference each other by name (`@automaker/types`), npm automatically resolves to local workspace
- **Atomic Commits**: All packages in one repo, single commit can change multiple packages
- **Single Version Control**: One git repository for entire project
- **Simplified CI/CD**: Build all packages in one pipeline
- **No Publish Step**: Use local packages without publishing to npm
- **Type Safety**: Shared TypeScript types enforce consistency across packages
- **Hoisting**: Dependencies hoisted to root node_modules (reduced duplication)
- **Simple Commands**: `npm install`, `npm run build` work across all packages

### Negative

- **Build Order**: Must build leaf packages before dependents
  - Mitigation: `npm run build:packages` builds in correct order
  - Mitigation: Add `prebuild` scripts for dependencies
- **Large node_modules**: Root node_modules contains all dependencies
  - Typical size: ~500MB-1GB (acceptable for modern machines)
- **Package Confusion**: Must distinguish between app and lib packages
  - Mitigation: Clear folder structure (`apps/` vs `libs/`)
- **Shared Versioning**: All packages share version in single commit
  - Mitigation: Use semantic versioning for releases
- **CI/CD Complexity**: Must build all packages even when only one changed
  - Mitigation: CI cache reduces build time
  - Future: Could use Nx/Turborepo for incremental builds

### Neutral

- **Publishing**: Packages can be published to npm as scoped packages (`@automaker/*`)
- **Tooling**: Standard npm commands, no special monorepo tools needed
- **Learning Curve**: Developers familiar with npm already know workspaces

## Alternatives Considered

### 1. Multi-Repos (Separate Git Repositories)

**Description**: Each package in separate git repository.

**Why Not Chosen**:
- **Synchronization Pain**: Changes across repos require multiple commits/PRs
- **Version Hell**: Must manage compatible versions across repos
- **No Atomic Changes**: Can't commit UI + Server + Utils change together
- **Complex Setup**: Must configure local development with `npm link` or similar
- **Fragmented History**: Cannot see full project history in one place
- **CI/CD Overhead**: Multiple pipelines, repos, and releases

**Advantages**:
- Clear ownership boundaries
- Independent versioning
- Smaller git clones

**Counterargument**: Automaker is tightly coupled system (UI + Server + Libs), benefits of monorepo far outweigh multi-repo benefits

### 2. Lerna (Monorepo Tool)

**Description**: Use Lerna for monorepo management.

**Why Not Chosen**:
- **Additional Dependency**: Lerna CLI adds tool to maintain
- **Complexity**: Lerna has learning curve and configuration
- **Overhead**: Lerna adds layer on top of npm workspaces
- **Maintenance**: Lerna updates required, potential breaking changes
- **Unnecessary**: npm workspaces provide same functionality natively

**When Lerna Would Be Better**:
- Publishing to npm with automatic version bumping
- Complex release workflows with changelog generation
- Independent package versioning

**Counterargument**: Automaker doesn't publish to npm (internal packages), so Lerna's versioning features are unused

### 3. Nx (Advanced Monorepo Tool)

**Description**: Use Nx for intelligent build orchestration.

**Why Not Chosen**:
- **Heavyweight**: Nx is complex, suited for large enterprises (50+ packages)
- **Configuration Overhead**: Requires Nx project configuration
- **Learning Curve**: Nx has advanced concepts (affected graph, caching)
- **Overkill**: Automaker has 9 packages, Nx suited for 50+
- **Build Overhead**: Nx computation overhead unnecessary for small project

**When Nx Would Be Better**:
- Large monorepos (50+ packages)
- Complex dependency graphs
- Need incremental builds (only build changed packages)
- CI/CD optimization (affected-based testing)

**Counterargument**: Automaker's build times are already fast (< 30 seconds), Nx optimization unnecessary

### 4. Turborepo (Build System)

**Description**: Use Turborepo for fast builds with caching.

**Why Not Chosen**:
- **Additional Dependency**: Turborepo CLI required
- **Configuration**: Requires turborepo.json config
- **Overkill**: Build times already acceptable (< 30 seconds)
- **Complexity**: Adds tooling layer without proportional benefit

**When Turborepo Would Be Better**:
- Very large codebase (100+ packages)
- Slow builds (10+ minutes)
- Remote caching needed across CI/CD

**Counterargument**: Automaker builds are fast, local caching sufficient

### 5. Yarn Workspaces

**Description**: Use Yarn workspaces instead of npm workspaces.

**Why Not Chosen**:
- **Tool Choice**: Yarn vs npm is preference, both support workspaces
- **Standardization**: npm is more widely used, more familiar
- **Compatibility**: npm workspaces have feature parity
- **No Benefit**: Yarn doesn't provide significant advantages for this use case

**Note**: Could switch to Yarn with minimal changes (same workspace syntax)

## Implementation Details

### Package.json Structure

**Root package.json**:
```json
{
  "name": "automaker",
  "private": true,
  "workspaces": [
    "apps/*",
    "libs/*"
  ],
  "scripts": {
    "build": "npm run build:packages && npm run build",
    "build:packages": "npm run build --workspaces --if-present",
    "build:server": "npm run build --workspace=@automaker/server",
    "build:electron": "npm run build --workspace=@automaker/ui -- --mode electron",
    "dev": "npm run dev --workspaces --if-present",
    "dev:web": "npm run dev --workspace=@automaker/ui",
    "dev:electron": "npm run dev --workspace=@automaker/ui -- --electron",
    "test:packages": "npm run test --workspaces --if-present",
    "lint": "eslint .",
    "format": "prettier --write ."
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "typescript": "5.9.6",
    "eslint": "^9.17.0",
    "prettier": "^3.4.2"
  }
}
```

**Library package.json** (example: `@automaker/types`):
```json
{
  "name": "@automaker/types",
  "version": "1.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch"
  },
  "dependencies": {}
}
```

**Application package.json** (example: `@automaker/server`):
```json
{
  "name": "@automaker/server",
  "version": "1.0.0",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc",
    "dev": "tsx watch src/index.ts"
  },
  "dependencies": {
    "@automaker/types": "*",
    "@automaker/utils": "*",
    "@automaker/prompts": "*",
    "@automaker/git-utils": "*",
    "express": "^5.0.0"
  }
}
```

### Import Resolution

```typescript
// In apps/server/src/services/AgentService.ts
import type { Feature, ExecuteOptions } from '@automaker/types';
import { createLogger, loadContextFiles } from '@automaker/utils';
import { getEnhancementPrompt } from '@automaker/prompts';
import { getFeatureDir } from '@automaker/platform';
import { resolveModelString } from '@automaker/model-resolver';
import { createWorktree } from '@automaker/git-utils';

// npm workspaces automatically resolves @automaker/* to local workspace packages
// No need for relative paths like '../../../libs/types/src'
```

### Build Process

**Full Build**:
```bash
# Build all packages in dependency order
npm run build:packages  # Builds libs/* first
npm run build          # Builds apps/*
```

**Individual Package Build**:
```bash
# Build specific package
npm run build --workspace=@automaker/utils

# Build app (with dependencies already built)
npm run build --workspace=@automaker/server
```

**Development Mode**:
```bash
# Run all packages in dev mode (concurrently)
npm run dev --workspaces --if-present

# Run specific package in dev mode
npm run dev --workspace=@automaker/ui
```

## Dependency Rules

**Enforced Convention** (not technically enforced):

1. **Leaf packages** (`@automaker/types`) have no internal dependencies
2. **Mid-level packages** depend only on leaf packages
3. **Top-level packages** (apps) depend on mid-level packages
4. **No circular dependencies** (enforced by structure)

**Dependency Tree**:
```
apps/ui ─┬─▶ @automaker/types
         ├─▶ @automaker/platform
         └─▶ @automaker/model-resolver

apps/server ─┬─▶ @automaker/types
             ├─▶ @automaker/utils
             ├─▶ @automaker/prompts
             ├─▶ @automaker/platform
             ├─▶ @automaker/model-resolver
             ├─▶ @automaker/dependency-resolver
             └─▶ @automaker/git-utils ─┬─▶ @automaker/types
                                      ├─▶ @automaker/utils
                                      └─▶ @automaker/platform
```

## Publishing Strategy

**Current**: Not published to npm (internal use only)

**Future Publishing** (if needed):
```bash
# Build all packages
npm run build:packages

# Publish specific package
npm publish --workspace=@automaker/types --access public

# Publish all packages
npm run publish:workspaces
```

**Version Management**:
- All packages share version in monorepo
- Single version for entire release (1.0.0)
- Changelog in root `CHANGELOG.md`

## Migration Path

**If project outgrows npm workspaces** (unlikely for current scale):

1. **Migrate to Nx**: Add nx.json, configure projects
   - Adds intelligent caching, affected builds
   - Required if build times exceed 5 minutes

2. **Migrate to Turborepo**: Add turbo.json
   - Adds remote caching, better CI/CD
   - Required if CI/CD becomes bottleneck

3. **Split to Multi-Repos**: Extract packages to separate repos
   - Required if packages need independent ownership
   - Required if packages need separate release cycles

**Indicators You've Outgrown npm Workspaces**:
- Build times > 5 minutes regularly
- Need incremental builds (only build changed packages)
- Need remote caching across CI/CD machines
- Packages require independent versioning
- Different teams own different packages

## Performance Impact

| Operation | Time | Notes |
|-----------|------|-------|
| npm install (fresh) | 30-60s | Installs all dependencies |
| npm install (cached) | 5-10s | Cached node_modules |
| npm run build:packages | 20-30s | All 7 library packages |
| npm run build (full) | 40-60s | Libraries + apps |
| npm run dev (all) | Concurrent | All packages in watch mode |

**Optimization**:
- Hoisted dependencies reduce disk usage
- Shared node_modules reduces install time
- TypeScript incremental compilation

## Related ADRs

- [ADR-003](ADR-003-file-based-storage.md) - File structure and storage
- [ADR-005](ADR-005-provider-pattern-ai.md) - Shared packages architecture

## References

- Code: `package.json` (root) - Workspace configuration
- Code: `package.json` (each package) - Package dependencies
- Docs: https://docs.npmjs.com/cli/using-npm/workspaces - npm workspaces documentation

## Date

2026-01-25

## Decision Makers

- Original: Automaker development team (inferred from code)
- Documented: KFID adoption process
