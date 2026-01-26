# ADR-005: Provider Pattern for AI Abstraction

## Status

Accepted

## Context

Automaker executes AI agents for feature implementation. AI services have different APIs, capabilities, and pricing models:

**AI Services**:
- **Anthropic Claude**: Claude Agent SDK, streaming responses, tool use
- **OpenAI Codex**: OpenAI API, code completion, different API format
- **OpenRouter**: Multi-model aggregator, unified API over many models
- **Future Services**: Google Gemini, Meta Llama, local models (Ollama), etc.

**Requirements**:
- **Multiple AI Services**: Support more than one AI provider
- **Consistent Interface**: Same API regardless of underlying provider
- **Easy Switching**: Change provider via configuration (no code changes)
- **Feature Parity**: All providers support core features (chat, streaming, tools)
- **Extensibility**: Easy to add new providers without modifying existing code
- **Provider-Specific Features**: Allow access to unique provider features when needed

## Decision

Use **Provider Pattern** to abstract AI service implementations behind unified interface.

**Implementation**:

1. **Provider Interface** (TypeScript):
   ```typescript
   interface AIProvider {
     name: string;
     executeAgent(config: AgentConfig): Promise<AgentResult>;
     streamAgent(config: AgentConfig): AsyncIterable<AgentEvent>;
     getModels(): Promise<ModelInfo[]>;
     validateApiKey(apiKey: string): Promise<boolean>;
   }
   ```

2. **Provider Implementations** (`apps/server/src/providers/`):
   - `ClaudeProvider.ts` - Anthropic Claude (default)
   - `CodexProvider.ts` - OpenAI Codex (experimental)
   - `OpenRouterProvider.ts` - OpenRouter aggregator (experimental)

3. **Provider Factory**:
   ```typescript
   function createProvider(providerName: string): AIProvider {
     switch (providerName) {
       case 'claude':
         return new ClaudeProvider();
       case 'codex':
         return new CodexProvider();
       case 'openrouter':
         return new OpenRouterProvider();
       default:
         throw new Error(`Unknown provider: ${providerName}`);
     }
   }
   ```

4. **Usage in Services**:
   ```typescript
   // In AgentService.ts
   const provider = createProvider(settings.provider);
   const result = await provider.executeAgent(config);
   ```

**Provider Selection** (via settings):
```json
{
  "provider": "claude",
  "claude": {
    "model": "claude-sonnet-4"
  }
}
```

## Consequences

### Positive

- **Abstraction**: Business logic (AgentService) independent of AI provider
- **Switching**: Change provider by updating settings (no code changes)
- **Testing**: Mock providers for testing without real API calls
- **Extensibility**: Add new provider by implementing interface
- **Provider Independence**: Can swap providers based on cost, performance, features
- **Graceful Degradation**: Can fallback to alternative provider if one fails
- **Provider Competition**: Easy to compare providers side-by-side
- **Future-Proof**: New AI services can be added without redesign

### Negative

- **Lowest Common Denominator**: Interface limited to features shared by all providers
  - Mitigation: Provider-specific methods for unique features
  - Mitigation: Optional interface methods (check if supported)
- **Abstraction Leaks**: Provider-specific behavior may leak through (rate limits, error formats)
  - Mitigation: Normalize errors and responses in provider layer
- **Maintenance Overhead**: Must update all providers when interface changes
  - Mitigation: Keep interface stable, version if needed
- **Provider Complexity**: Each provider requires testing, maintenance
  - Mitigation: Focus on primary provider (Claude), keep others experimental
- **Indirection**: Extra layer of abstraction adds complexity
  - Mitigation: Most users use default provider (Claude), abstraction hidden

### Neutral

- **Provider Configuration**: Settings file must support provider-specific options
- **Model Selection**: Models differ by provider (Claude vs GPT-4 vs others)
- **API Key Management**: Each provider requires separate API key
- **Cost Tracking**: Must track costs separately per provider

## Alternatives Considered

### 1. Single Provider (Claude Only)

**Description**: Hardcode Anthropic Claude, no abstraction layer.

**Why Not Chosen**:
- **Lock-in**: Tied to Claude, cannot switch providers
- **No Competition**: Cannot leverage price/performance of other providers
- **Risk**: If Claude raises prices or degrades, no easy migration path
- **Limited**: Users may prefer other models (GPT-4, local models, etc.)

**Advantages**:
- Simpler codebase (no abstraction)
- Direct access to Claude-specific features
- Less code to maintain

**Counterargument**: Provider pattern adds minimal complexity (1 interface, 3 implementations) while providing significant flexibility

### 2. Direct API Calls in Services

**Description**: Call Claude API directly in AgentService, no abstraction.

**Why Not Chosen**:
- **Tight Coupling**: AgentService tied to Claude SDK
- **Hard to Switch**: Must modify AgentService to change provider
- **No Testing**: Cannot mock AI calls without real API
- **Code Duplication**: API call logic duplicated across services

### 3. Adapter Pattern (Third-Party Library)

**Description**: Use library like AI SDK (Vercel AI SDK, LangChain).

**Why Not Chosen**:
- **Heavyweight**: Libraries add significant dependencies
- **Overkill**: Automaker needs only chat + streaming + tools
- **Control**: Want full control over agent execution (context loading, planning modes)
- **Learning Curve**: Team must learn library's abstractions

**When Library Would Be Better**:
- Complex multi-agent workflows
- Need to support 10+ providers
- Want standardized prompts/tools

**Counterargument**: Custom provider layer tailored to Automaker's needs, simpler than generic library

### 4. Plugin System

**Description**: Allow users to write custom provider plugins.

**Why Not Chosen**:
- **Complexity**: Plugin system requires loader, sandboxing, versioning
- **Security**: User plugins could compromise system
- **Overkill**: Most users use built-in providers
- **Maintenance**: Must maintain plugin API stability

**Future Enhancement**: Add plugin system if requested by users

### 5. Microservice per Provider

**Description**: Each provider in separate microservice.

**Why Not Chosen**:
- **Overhead**: Multiple services to deploy, monitor, maintain
- **Network Latency**: Inter-service calls add delay
- **Complexity**: Service discovery, health checks, retries
- **Overkill**: Single-process architecture sufficient

## Implementation Details

### Provider Interface

```typescript
// apps/server/src/providers/types.ts
export interface AIProvider {
  readonly name: string;

  // Execute agent with streaming
  async executeAgent(config: AgentConfig): Promise<AgentResult>;

  // Stream agent events (preferred)
  streamAgent(config: AgentConfig): AsyncIterable<AgentEvent>;

  // List available models
  getModels(): Promise<ModelInfo[]>;

  // Validate API key
  validateApiKey(apiKey: string): Promise<boolean>;

  // Provider-specific configuration
  configure(options: ProviderOptions): void;
}
```

### Claude Provider Implementation

```typescript
// apps/server/src/providers/ClaudeProvider.ts
import { Anthropic } from '@anthropic-ai/agent-sdk';

export class ClaudeProvider implements AIProvider {
  readonly name = 'claude';
  private client: Anthropic;

  constructor(apiKey?: string) {
    this.client = new Anthropic({ apiKey });
  }

  async *streamAgent(config: AgentConfig): AsyncIterable<AgentEvent> {
    const stream = await this.client.tools.stream({
      model: config.model,
      messages: config.messages,
      tools: config.tools,
      maxTokens: config.maxTokens
    });

    for await (const event of stream) {
      if (event.type === 'text') {
        yield { type: 'agent:output', data: event.text };
      } else if (event.type === 'tool_use') {
        yield { type: 'agent:toolUse', data: event.toolUse };
      }
    }
  }

  getModels(): Promise<ModelInfo[]> {
    return Promise.resolve([
      { id: 'claude-opus-4-5', name: 'Claude Opus 4.5' },
      { id: 'claude-sonnet-4', name: 'Claude Sonnet 4' },
      { id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5' }
    ]);
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    try {
      await this.client.messages.create({ maxTokens: 1, messages: [] });
      return true;
    } catch {
      return false;
    }
  }
}
```

### Provider Factory

```typescript
// apps/server/src/providers/index.ts
export function createProvider(
  providerName: string,
  credentials: Credentials
): AIProvider {
  switch (providerName) {
    case 'claude':
      return new ClaudeProvider(credentials.anthropicApiKey);
    case 'codex':
      return new CodexProvider(credentials.openaiApiKey);
    case 'openrouter':
      return new OpenRouterProvider(credentials.openrouterApiKey);
    default:
      throw new Error(`Unknown provider: ${providerName}`);
  }
}

export const DEFAULT_PROVIDER = 'claude';
```

### Usage in AgentService

```typescript
// apps/server/src/services/AgentService.ts
export class AgentService {
  private provider: AIProvider;

  constructor(settings: Settings) {
    this.provider = createProvider(
      settings.provider || DEFAULT_PROVIDER,
      loadCredentials()
    );
  }

  async executeFeature(feature: Feature): Promise<void> {
    const config: AgentConfig = {
      model: feature.model,
      messages: await this.buildMessages(feature),
      tools: this.getTools()
    };

    // Stream events regardless of provider
    for await (const event of this.provider.streamAgent(config)) {
      this.events.emit(event.type, event.data);
    }
  }
}
```

## Provider-Specific Features

Each provider may have unique features. Access via provider-specific interface:

```typescript
// Provider-specific interface (optional methods)
interface ClaudeProviderExtension {
  setThinkingLevel(level: ThinkingLevel): void;
  setExtendedThinking(enabled: boolean): void;
}

// Usage
if (isClaudeProvider(provider)) {
  provider.setThinkingLevel('high');
}
```

## Configuration Schema

**Settings JSON**:
```json
{
  "provider": "claude",
  "providers": {
    "claude": {
      "model": "claude-sonnet-4",
      "thinkingLevel": "medium",
      "extendedThinking": false
    },
    "codex": {
      "model": "gpt-4-turbo",
      "temperature": 0.7
    },
    "openrouter": {
      "model": "anthropic/claude-sonnet-4",
      "fallback": "openai/gpt-4-turbo"
    }
  }
}
```

## Adding New Providers

To add a new AI provider:

1. **Create Provider Class**:
   ```typescript
   // apps/server/src/providers/NewProvider.ts
   export class NewProvider implements AIProvider {
     readonly name = 'newprovider';
     // Implement interface methods
   }
   ```

2. **Register in Factory**:
   ```typescript
   // apps/server/src/providers/index.ts
   import { NewProvider } from './NewProvider';

   export function createProvider(...) {
     switch (providerName) {
       // ... existing cases
       case 'newprovider':
         return new NewProvider(apiKey);
     }
   }
   ```

3. **Update Settings Schema**:
   ```json
   {
     "providers": {
       "newprovider": {
         "model": "default-model",
         "option": "value"
       }
     }
   }
   ```

4. **Update Documentation**:
   - Add provider to [Provider API docs](../../integration/api-contracts/providers-api.md)
   - Document provider-specific options

## Testing Strategy

**Mock Provider** (for testing):
```typescript
class MockProvider implements AIProvider {
  readonly name = 'mock';
  async *streamAgent(config: AgentConfig): AsyncIterable<AgentEvent> {
    yield { type: 'agent:output', data: 'Mock response' };
    yield { type: 'agent:complete', data: {} };
  }
  // ... other methods
}
```

**Usage in Tests**:
```typescript
const mockProvider = new MockProvider();
const service = new AgentService(settings, mockProvider);
await service.executeFeature(feature);
// Verify events emitted without real API call
```

## Current Provider Status

| Provider | Status | Stability | Features |
|----------|--------|-----------|----------|
| **Claude** | ✅ Default | Production | Full support (streaming, tools, thinking) |
| **Codex** | ⚠️ Experimental | Unstable | Basic support (streaming) |
| **OpenRouter** | ⚠️ Experimental | Unstable | Basic support (model routing) |
| **Local Models** | ❌ Not Implemented | N/A | Future work (Ollama integration) |

## Future Enhancements

- **Provider Fallback**: Automatic fallback if primary provider fails
- **Provider Chains**: Route to different providers based on feature type
- **Cost Optimization**: Automatically choose cheapest provider for task
- **Local Model Support**: Ollama, llama.cpp integration
- **Hybrid Execution**: Use multiple providers for different stages
- **Provider Health Monitoring**: Track uptime, latency, error rates

## Security Considerations

- **API Key Storage**: Keys stored in `data/credentials.json` (permissions 0600)
- **Key Rotation**: Support rotating API keys without restart
- **Provider Trust**: Only use reputable providers (Claude, OpenAI)
- **Data Privacy**: Check provider data retention policies
- **Rate Limiting**: Implement client-side rate limiting to prevent overages

## Performance Impact

| Provider | Latency (P50) | Latency (P95) | Cost/M Tokens |
|----------|---------------|---------------|---------------|
| Claude (Opus) | 2-5s | 8-15s | $15 |
| Claude (Sonnet) | 1-3s | 5-10s | $3 |
| Codex (GPT-4) | 2-6s | 10-20s | $10 |
| OpenRouter | Varies | Varies | Varies |

## References

- Code: `apps/server/src/providers/` - Provider implementations
- Code: `apps/server/src/services/AgentService.ts` - Provider usage
- API: [Providers API](../../integration/api-contracts/providers-api.md) - Provider endpoints

## Related ADRs

- [ADR-006](ADR-006-claude-agent-sdk.md) - Claude SDK as default provider
- [ADR-001](ADR-001-event-driven-architecture.md) - Event streaming from providers

## Date

2026-01-25

## Decision Makers

- Original: Automaker development team (inferred from code)
- Documented: KFID adoption process
