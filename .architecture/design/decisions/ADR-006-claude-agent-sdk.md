# ADR-006: Claude Agent SDK for AI Execution

## Status

Accepted

## Context

Automaker needs to execute AI agents that can autonomously implement features. Agents must:
- **Read Files**: Inspect source code to understand codebase
- **Write Files**: Create and modify code files
- **Execute Commands**: Run shell commands (git, npm, tests)
- **Plan**: Create implementation plans before coding
- **Reason**: Think through complex problems
- **Iterate**: Retry on failures, handle errors

**Options for AI Agent Execution**:
- **Raw HTTP API**: Direct API calls to Anthropic Messages API
- **Generic Agent Frameworks**: LangChain, AutoGPT, CrewAI
- **Claude Agent SDK**: Official Anthropic SDK for tool use agents
- **Custom Implementation**: Build custom agent orchestration

## Decision

Use **Claude Agent SDK** (`@anthropic-ai/agent-sdk`) for AI agent execution.

**Rationale**:
- **Official SDK**: Built and maintained by Anthropic
- **Tool Use**: Native support for tool use (read_file, write_file, execute_command)
- **Streaming**: Built-in streaming for real-time output
- **Type Safety**: TypeScript support with full types
- **Optimization**: Optimized for Claude models (thinking, extended thinking)
- **Simplicity**: Less abstraction overhead than generic frameworks
- **Updates**: Automatic updates for new Claude features

**Implementation**:

```typescript
// apps/server/src/providers/ClaudeProvider.ts
import { Anthropic } from '@anthropic-ai/agent-sdk';

const client = new Anthropic({ apiKey });

const stream = await client.tools.stream({
  model: 'claude-sonnet-4-20250514',
  messages: [{ role: 'user', content: prompt }],
  tools: [
    {
      name: 'read_file',
      description: 'Read a file from the filesystem',
      input_schema: {
        type: 'object',
        properties: {
          path: { type: 'string' }
        },
        required: ['path']
      }
    },
    {
      name: 'write_file',
      description: 'Write content to a file',
      input_schema: { /* ... */ }
    },
    {
      name: 'execute_command',
      description: 'Execute a shell command',
      input_schema: { /* ... */ }
    }
  ],
  maxTokens: 8192
});

for await (const event of stream) {
  if (event.type === 'text') {
    // Stream text output to UI
  } else if (event.type === 'tool_use') {
    // Execute tool and return result to agent
  }
}
```

## Consequences

### Positive

- **Official Support**: Built by Anthropic, ensures compatibility
- **Tool Use**: Excellent tool support (3 built-in tools match Automaker needs)
- **Streaming**: Real-time streaming provides responsive UX
- **Type Safety**: Full TypeScript types prevent bugs
- **Optimized for Claude**: Thinking modes, extended thinking built-in
- **Reliability**: Less risk of bugs than custom implementation
- **Updates**: Automatic support for new Claude features
- **Documentation**: Well-documented with examples
- **Error Handling**: Built-in retry logic and error handling
- **Token Management**: Automatic token counting, max_tokens enforcement

### Negative

- **Vendor Lock-in**: Tied to Anthropic Claude (mitigated by provider pattern)
- **Limited Tools**: Only 3 tools (read_file, write_file, execute_command)
  - Mitigation: Can extend with custom tools
  - Mitigation: 3 tools sufficient for most coding tasks
- **Abstraction Limits**: Less control than custom implementation
  - Cannot customize tool execution logic
  - Must follow SDK's agent loop
- **SDK Size**: Adds dependency (~5MB bundled)
- **Versioning**: Must track SDK versions for compatibility

### Neutral

- **Learning Curve**: Team must learn Agent SDK API
- **Debugging**: Debugging agent behavior requires SDK knowledge
- **Testing**: Must mock Agent SDK for unit tests

## Alternatives Considered

### 1. Raw Anthropic Messages API

**Description**: Direct HTTP calls to Anthropic Messages API with custom tool execution.

**Why Not Chosen**:
- **Reimplementation**: Must build agent loop, tool execution, streaming
- **Error Handling**: Must implement retry logic, error handling
- **Token Management**: Must track token usage, enforce max_tokens
- **Maintenance**: Must keep up with API changes
- **Complexity**: More code to maintain (agent loop is complex)

**Advantages**:
- Full control over agent execution
- No SDK dependency
- Can customize tool execution

**Counterargument**: Agent SDK provides these features out-of-box, custom implementation reinvents wheel

### 2. LangChain

**Description**: Use LangChain framework for agent orchestration.

**Why Not Chosen**:
- **Heavyweight**: LangChain is large (100+ dependencies)
- **Overkill**: Automaker needs simple tool use agents
- **Abstraction Overhead**: LangChain adds layers of abstraction
- **Learning Curve**: Complex framework with many concepts
- **Generic**: Not optimized for Claude specifically

**When LangChain Would Be Better**:
- Complex multi-agent systems
- Need to swap between many providers
- Require advanced features (memory, chains, vector stores)

**Counterargument**: Automaker's needs are simple (3 tools, 1 provider), Agent SDK sufficient

### 3. AutoGPT / BabyAGI

**Description**: Use autonomous agent frameworks.

**Why Not Chosen**:
- **Different Paradigm**: These frameworks focus on task decomposition, not tool use
- **Less Control**: Framework manages agent loop, hard to customize
- **Overhead**: Complex setup for simple use case
- **Reliability**: Less mature than Claude Agent SDK

### 4. Custom Implementation

**Description**: Build custom agent orchestration layer.

**Why Not Chosen**:
- **Reinventing Wheel**: Agent SDK already solves this problem
- **Maintenance Burden**: Must maintain agent loop code
- **Bug Risk**: Tool execution, streaming, error handling are complex
- **Opportunity Cost**: Time spent on custom agent = time not on core features

**When Custom Would Be Better**:
- Need to support features not in Agent SDK
- Need to support multiple providers with unified interface
- Need highly optimized performance

**Counterargument**: Provider pattern + Agent SDK provides abstraction without custom implementation

### 5. OpenAI Assistants API

**Description**: Use OpenAI's Assistants API (function calling).

**Why Not Chosen**:
- **Different Provider**: Locked into OpenAI, not Claude
- **Different Paradigm**: Assistants API stateful, different execution model
- **Less Control**: OpenAI manages agent execution on their servers

## Implementation Details

### Tool Definitions

**Built-in Tools** (from Claude Agent SDK):

```typescript
const tools = [
  {
    name: 'read_file',
    description: 'Read the contents of a file',
    input_schema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Absolute path to file'
        }
      },
      required: ['path']
    }
  },
  {
    name: 'write_file',
    description: 'Write content to a file',
    input_schema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Absolute path to file'
        },
        content: {
          type: 'string',
          description: 'Content to write'
        }
      },
      required: ['path', 'content']
    }
  },
  {
    name: 'execute_command',
    description: 'Execute a shell command',
    input_schema: {
      type: 'object',
      properties: {
        command: {
          type: 'string',
          description: 'Command to execute'
        }
      },
      required: ['command']
    }
  }
];
```

**Custom Tools** (extended by Automaker):

```typescript
// Custom tool for git operations
const gitCommitTool = {
  name: 'git_commit',
  description: 'Commit changes to git',
  input_schema: {
    type: 'object',
    properties: {
      message: { type: 'string' }
    },
    required: ['message']
  }
};
```

### Agent Execution Flow

```
User creates feature
    ↓
Server loads context files (CLAUDE.md, etc.)
    ↓
Server builds prompt (feature description + context + git diffs)
    ↓
Server calls Agent SDK with tools
    ↓
┌─────────────────────────────────┐
│  Agent Loop (Claude Agent SDK)  │
│                                 │
│  1. Think (optional)            │
│  2. Generate plan (optional)    │
│  3. Use tools (read/write/exec) │
│  4. Observe results             │
│  5. Repeat until done           │
└─────────────────────────────────┘
    ↓
SDK streams events to server
    ↓
Server broadcasts to UI via WebSocket
    ↓
User sees real-time output
```

### Tool Execution Implementation

```typescript
// apps/server/src/providers/ClaudeProvider.ts
async *streamAgent(config: AgentConfig): AsyncIterable<AgentEvent> {
  const stream = await this.client.tools.stream({
    model: config.model,
    messages: config.messages,
    tools: config.tools,
    maxTokens: config.maxTokens
  });

  for await (const event of stream) {
    switch (event.type) {
      case 'text':
        yield { type: 'agent:output', data: event.text };
        break;

      case 'tool_use':
        const { toolUse } = event;
        const result = await this.executeTool(toolUse);
        yield { type: 'agent:toolUse', data: toolUse };
        yield { type: 'agent:toolResult', data: result };
        break;

      case 'error':
        yield { type: 'agent:error', data: event.error };
        break;
    }
  }
}

private async executeTool(toolUse: ToolUse): Promise<string> {
  switch (toolUse.name) {
    case 'read_file':
      return await fs.readFile(toolUse.path, 'utf-8');

    case 'write_file':
      await fs.writeFile(toolUse.path, toolUse.content);
      return 'File written successfully';

    case 'execute_command':
      const result = await spawnProcess(
        toolUse.command,
        { shell: true, cwd: this.worktreePath }
      );
      return result.stdout + result.stderr;

    default:
      throw new Error(`Unknown tool: ${toolUse.name}`);
  }
}
```

### Thinking Modes

**Claude Agent SDK supports thinking modes**:

```typescript
const stream = await this.client.tools.stream({
  model: 'claude-sonnet-4-20250514',
  messages,
  tools,
  thinking: {
    type: 'enabled',
    budget_tokens: 10000  // Medium thinking
  }
});
```

**Automaker exposes as thinking levels**:
- `none`: No thinking (direct execution)
- `low`: 1024 thinking tokens
- `medium`: 10000 thinking tokens
- `high`: 16000 thinking tokens
- `ultrathink`: 32000 thinking tokens (Opus only)

### Extended Thinking

**For complex problems** (Opus only):

```typescript
const stream = await this.client.tools.stream({
  model: 'claude-opus-4-5-20251101',
  extendedThinking: {
    type: 'enabled',
    budget_tokens: 200000  // 200K thinking tokens
  }
});
```

## Integration with Automaker

### Planning Modes

**Automaker's planning modes map to Agent SDK usage**:

| Planning Mode | Agent SDK Usage |
|---------------|-----------------|
| `skip` | Direct execution, no planning |
| `lite` | Agent creates outline, proceeds |
| `spec` | Agent creates plan, waits for approval |
| `full` | Multi-agent parallel execution |

**Implementation** (`apps/server/src/services/AgentService.ts`):

```typescript
if (feature.planningMode === 'spec') {
  // Phase 1: Create plan
  const plan = await this.createPlan(feature);
  await this.savePlan(feature.id, plan);

  // Phase 2: Wait for user approval
  await this.waitForApproval(feature.id);

  // Phase 3: Execute with approved plan
  await this.executeAgent(feature, { plan });
} else if (feature.planningMode === 'skip') {
  // Direct execution
  await this.executeAgent(feature);
}
```

### Context Injection

**Automaker loads context files for agent prompts**:

```typescript
const contextFiles = await loadContextFiles(projectPath);
const contextPrompt = contextFiles.map(file => {
  return `# Context: ${file.path}\n\n${file.content}`;
}).join('\n\n');

const messages = [
  {
    role: 'user',
    content: `${contextPrompt}\n\n${feature.description}`
  }
];
```

## Testing Strategy

**Mock Agent SDK for testing**:

```typescript
// tests/mocks/ClaudeProvider.mock.ts
class MockClaudeProvider {
  async *streamAgent(config: AgentConfig) {
    yield { type: 'agent:output', data: 'Mock plan' };
    yield { type: 'agent:complete', data: { plan: '...' } };
  }
}

// tests/AgentService.test.ts
const mockProvider = new MockClaudeProvider();
const service = new AgentService(settings, mockProvider);
await service.executeFeature(feature);
expect(service.getPlan(feature.id)).toEqual(expectedPlan);
```

## Performance Impact

| Operation | Time | Notes |
|-----------|------|-------|
| Agent SDK initialization | < 100ms | One-time cost |
| Tool execution (read_file) | 10-50ms | File I/O |
| Tool execution (write_file) | 10-50ms | File I/O |
| Tool execution (execute_command) | Varies | Depends on command |
| Agent loop iteration | 500ms-5s | API latency + tool execution |
| Typical feature execution | 30s-5min | Depends on complexity |

**Optimizations**:
- Tool execution in worktree (isolated, fast)
- Streaming reduces perceived latency
- Async tool execution (parallel when possible)

## Security Considerations

- **Tool Authorization**: Validate tool inputs before execution
- **Path Traversal**: Prevent reading/writing outside worktree
- **Command Injection**: Sanitize shell command inputs
- **API Key Protection**: Keys stored securely, never logged
- **Rate Limiting**: Respect API rate limits to avoid overages

## Future Enhancements

- **Custom Tools**: Add specialized tools (git_commit, run_tests, etc.)
- **Tool Composition**: Combine multiple tools in higher-level abstractions
- **Multi-Agent**: Parallel agents for different aspects (frontend, backend, tests)
- **Tool Caching**: Cache file reads to reduce API calls
- **Tool Batching**: Batch multiple operations together

## References

- Code: `apps/server/src/providers/ClaudeProvider.ts` - Provider implementation
- Code: `apps/server/src/services/AgentService.ts` - Agent service usage
- Docs: https://docs.anthropic.com/en/docs/claude-agent-sdk - Claude Agent SDK docs
- API: [Agent API](../../integration/api-contracts/agent-api.md) - Automaker agent endpoints

## Related ADRs

- [ADR-001](ADR-001-event-driven-architecture.md) - Streaming agent events
- [ADR-002](ADR-002-git-worktree-isolation.md) - Agent execution in worktrees
- [ADR-005](ADR-005-provider-pattern-ai.md) - Provider abstraction

## Date

2026-01-25

## Decision Makers

- Original: Automaker development team (inferred from code)
- Documented: KFID adoption process
