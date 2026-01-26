# ADR-001: Event-Driven Architecture with WebSocket

## Status

Accepted

## Context

Automaker executes long-running AI agent operations that can take seconds to minutes to complete. Users need real-time feedback about agent progress, output, and errors during execution. Traditional request-response HTTP patterns are insufficient for streaming real-time updates to the UI.

**Requirements**:
- Stream agent output as it's generated (not after completion)
- Display tool use in real-time (file reads, writes, commands)
- Show progress indicators (planning, executing, verifying stages)
- Support multiple simultaneous UI clients viewing the same session
- Low latency updates (< 100ms from server event to UI update)
- Graceful handling of connection drops and reconnections

**Constraints**:
- Must work in both web browser and Electron desktop modes
- Should not require complex infrastructure (message brokers, etc.)
- Need to support localhost deployment (single machine)

## Decision

Adopt an **Event-Driven Architecture** using **WebSocket** for real-time bi-directional communication between server and UI.

**Implementation**:

1. **Server-Side Event Emission**:
   - All operations emit typed events via `createEventEmitter()` (from `lib/events.ts`)
   - Event types include: `agent:output`, `agent:progress`, `agent:complete`, `agent:error`, etc.
   - Events broadcast to all connected WebSocket clients

2. **WebSocket Server**:
   - Single WebSocket server on port 3008 (same as HTTP server)
   - Broadcasts all emitted events to connected clients as JSON
   - No client-to-server messaging over WebSocket (uses HTTP REST for commands)

3. **Client-Side Event Handling**:
   - UI connects to `ws://localhost:3008` on startup
   - Listens for typed events and updates Zustand store
   - Automatic reconnection on connection drop

**Code Example** (from `apps/server/src/lib/events.ts`):

```typescript
// Server emits events
const events = createEventEmitter();
events.emit('agent:output', {
  sessionId,
  content: "Reading file: src/auth.ts",
  role: 'assistant'
});

// WebSocket broadcasts to all clients
wss.clients.forEach(client => {
  if (client.readyState === WebSocket.OPEN) {
    client.send(JSON.stringify({
      type: 'agent:output',
      data: { sessionId, content, role }
    }));
  }
});
```

**Alternative Considered**: Server-Sent Events (SSE)
- Also supports real-time streaming
- Unidirectional only (server → client)
- Not chosen because WebSocket provides more flexibility for future bi-directional features

## Consequences

### Positive

- **Real-Time User Experience**: Users see agent output as it's generated, not after completion
- **Responsive UI**: Progress indicators and tool use display immediately
- **Scalable to Multiple Clients**: Multiple browser tabs/windows can observe same agent session
- **Simple Implementation**: No message broker or complex infrastructure needed
- **Low Latency**: Typical event delivery < 50ms on localhost
- **Separation of Concerns**: Command operations use HTTP REST, streaming uses WebSocket

### Negative

- **Connection Management Complexity**: Must handle disconnections, reconnections gracefully
- **State Synchronization**: UI must re-sync state after reconnection
- **Limited Scalability**: WebSocket connections limited to single server process
  - Typical limit: ~10,000 concurrent connections per process
  - Not an issue for local single-user deployment
- **Browser Compatibility**: Requires WebSocket support (IE 10+, all modern browsers)

### Neutral

- **Event Schema Evolution**: Event types and payloads must be versioned carefully
- **Testing**: Requires WebSocket client mocking in tests
- **Debugging**: WebSocket traffic harder to inspect than HTTP (need specialized tools)

## Alternatives Considered

### 1. HTTP Long Polling

**Description**: Client repeatedly polls server for updates at intervals.

**Why Not Chosen**:
- Higher latency (polling interval introduces delay)
- Increased server load (constant polling even when no updates)
- Inefficient bandwidth usage
- Poor user experience (jerky updates, not smooth streaming)

### 2. Server-Sent Events (SSE)

**Description**: Unidirectional streaming from server to client over HTTP.

**Why Not Chosen**:
- Unidirectional only (server → client)
- Less flexible than WebSocket for future features
- Some browser connection limits (typically 6 per domain)
- WebSocket offers same benefits with more flexibility

### 3. GraphQL Subscriptions

**Description**: GraphQL subscription protocol over WebSocket.

**Why Not Chosen**:
- Adds complexity (GraphQL server, schema, resolvers)
- Overkill for simple event streaming
- Automaker uses REST API, not GraphQL

### 4. Message Broker (RabbitMQ, Redis Pub/Sub)

**Description**: Use message broker for event distribution.

**Why Not Chosen**:
- Requires additional infrastructure (broker service)
- Overkill for single-server local deployment
- Adds deployment complexity for users
- Not needed for current scale (single user)

## Implementation Notes

**Event Types** (from code analysis):

- `agent:output` - Agent textual output
- `agent:progress` - Progress indicators (stage, message, tool)
- `agent:complete` - Agent execution finished
- `agent:error` - Execution error
- `feature:updated` - Feature metadata changed
- `worktree:created` - Git worktree created
- `worktree:deleted` - Git worktree removed
- 25+ total event types across all domains

**Reconnection Logic** (from `apps/ui/src/lib/websocket.ts`):

```typescript
// Automatic reconnection with exponential backoff
let reconnectDelay = 1000;
ws.onclose = () => {
  setTimeout(() => {
    connectWebSocket();
    reconnectDelay = Math.min(reconnectDelay * 2, 30000);
  }, reconnectDelay);
};
```

## References

- Code: `apps/server/src/lib/events.ts` - Event emitter implementation
- Code: `apps/server/src/index.ts:145-167` - WebSocket server setup
- Code: `apps/ui/src/lib/websocket.ts` - Client WebSocket connection
- Code: `apps/ui/src/hooks/useWebSocket.ts` - React hook for WebSocket events
- Integration: [WebSocket Events](../../integration/websocket-events.md) - Full event catalog

## Related ADRs

- None (foundational decision)

## Date

2026-01-25

## Decision Makers

- Original: Automaker development team (inferred from code)
- Documented: KFID adoption process
