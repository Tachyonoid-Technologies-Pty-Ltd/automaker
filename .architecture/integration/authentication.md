# Authentication & Authorization

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (apps/server/src/lib/auth.ts, providers/) -->
<!-- Status: generated -->

## Overview

Automaker supports multiple authentication methods for accessing Claude and other AI providers. The system automatically detects available authentication mechanisms and uses the most appropriate one.

## Authentication Methods

### 1. Claude Code CLI (Primary - Recommended)

**Automatic Detection**: Automaker integrates with your authenticated Claude Code CLI installation.

**Setup**:
```bash
# Install Claude Code CLI
npm install -g @anthropic-ai/claude-code

# Authenticate
claude auth login
```

**Detection Process**:
1. Check for `~/.claude/` directory (Linux/macOS) or `%USERPROFILE%\.claude\` (Windows)
2. Verify `credentials.json` exists
3. Read authentication token

**Advantages**:
- No manual API key management
- Automatic updates when CLI refreshes tokens
- Shared authentication across tools

**Configuration**: None required - auto-detected

---

### 2. Manual API Key

**Environment Variable**:
```bash
ANTHROPIC_API_KEY=sk-ant-api03-...
```

**Settings File** (`{DATA_DIR}/credentials.json`):
```json
{
  "version": 1,
  "anthropicApiKey": "sk-ant-api03-...",
  "encrypted": false
}
```

**Priority**: Used only if Claude Code CLI authentication not found

**Security**: Store in environment variable, not in code

---

### 3. Claude-Compatible Providers

Custom AI providers (OpenRouter, custom endpoints).

**Configuration** (Settings UI or `settings.json`):
```json
{
  "claudeCompatibleProviders": [
    {
      "id": "openrouter-provider",
      "name": "OpenRouter",
      "type": "openrouter",
      "baseUrl": "https://openrouter.ai/api/v1",
      "apiKeySource": "env",
      "apiKeyEnvVar": "OPENROUTER_API_KEY",
      "defaultModel": "sonnet"
    }
  ]
}
```

**API Key Sources**:
- `credentials` - From `credentials.json`
- `env` - From environment variable

---

## Authentication Flow

### Startup Sequence

```
1. Server starts
       ↓
2. Check for Claude Code CLI
   - Look for ~/.claude/credentials.json
   - Extract authentication token
       ↓
3. If CLI auth found:
   ✓ Use CLI authentication

4. If CLI auth NOT found:
   Check ANTHROPIC_API_KEY env var
       ↓
5. If env var found:
   ✓ Use API key

6. If no auth found:
   Check DATA_DIR/credentials.json
       ↓
7. If credentials.json has API key:
   ✓ Use stored API key

8. If NO authentication:
   ⚠ Warn user, some features unavailable
```

### Per-Request Authentication

```
1. API request received
       ↓
2. Determine provider (Claude, OpenRouter, custom)
       ↓
3. Get provider configuration
       ↓
4. Resolve API key:
   - CLI credentials (if Claude)
   - Environment variable
   - credentials.json
       ↓
5. Add authentication header:
   Authorization: Bearer <api-key>
       ↓
6. Make API request
```

---

## Provider-Specific Authentication

### Anthropic Claude

**Headers**:
```http
x-api-key: <api-key>
anthropic-version: 2023-06-01
```

**Detection Priority**:
1. Claude Code CLI credentials
2. `ANTHROPIC_API_KEY` env var
3. `credentials.json` anthropicApiKey

---

### OpenRouter

**Headers**:
```http
Authorization: Bearer <api-key>
HTTP-Referer: https://automaker.dev
X-Title: Automaker
```

**Configuration**:
```json
{
  "type": "openrouter",
  "baseUrl": "https://openrouter.ai/api/v1",
  "apiKeyEnvVar": "OPENROUTER_API_KEY"
}
```

---

### Custom Endpoints

**Headers**:
```http
Authorization: Bearer <api-key>
# Plus any custom headers from provider config
```

**Configuration**:
```json
{
  "type": "custom",
  "baseUrl": "https://custom-api.example.com",
  "apiKeyEnvVar": "CUSTOM_API_KEY",
  "headers": {
    "X-Custom-Header": "value"
  }
}
```

---

## Optional Server API Key

Protect Automaker's HTTP API with authentication.

**Configuration**:
```bash
AUTOMAKER_API_KEY=your-secret-key
```

**Usage**:
```http
Authorization: Bearer your-secret-key
```

**Endpoints Protected**:
- All `/api/*` endpoints except `/api/health`

**WebSocket Authentication**:
- Token generated during HTTP authentication
- Included in WebSocket connection URL

---

## GitHub Authentication

For GitHub integration features (issue import, PR management).

**Method**: GitHub CLI (gh)

**Setup**:
```bash
# Install GitHub CLI
brew install gh  # macOS
# or download from https://cli.github.com

# Authenticate
gh auth login
```

**Detection**: Automatic via `gh auth status`

**Usage**: GitHub API calls made via `gh api` command

---

## Docker Authentication

When running in Docker, mount authentication configs.

### Claude Code CLI in Docker

```yaml
services:
  server:
    volumes:
      # Linux/macOS
      - ~/.claude:/home/automaker/.claude
      # Windows
      - C:/Users/YourName/.claude:/home/automaker/.claude
```

**Important**: Do NOT use `:ro` (read-only) - CLI writes debug files

### GitHub CLI in Docker

```yaml
services:
  server:
    volumes:
      - ~/.config/gh:/home/automaker/.config/gh
      - ~/.gitconfig:/home/automaker/.gitconfig:ro
    environment:
      - GH_TOKEN=${GH_TOKEN}
```

---

## Credential Storage

### Location

**Global Settings**: `{DATA_DIR}/credentials.json` (default: `./data/credentials.json`)

**Format**:
```json
{
  "version": 1,
  "anthropicApiKey": "sk-ant-api03-...",
  "encrypted": false
}
```

### Security

**Encryption**: Planned but not yet implemented (`encrypted: false`)

**Permissions**: File should be readable only by user (chmod 600)

**Best Practices**:
- Store in environment variables when possible
- Use Claude Code CLI authentication (most secure)
- Never commit credentials.json to git (.gitignored by default)

---

## Auto-Login (Development Only)

**Environment Variable**:
```bash
AUTOMAKER_AUTO_LOGIN=true
```

**Effect**: Skips authentication prompt during development

**Restrictions**:
- Disabled when `NODE_ENV=production`
- Development convenience only
- Not for production use

---

## Authentication Status

### Check Authentication

**Endpoint**: `POST /api/auth/status`

**Response**:
```json
{
  "success": true,
  "data": {
    "authenticated": true,
    "method": "cli",
    "provider": "claude",
    "hasApiKey": true
  }
}
```

**Methods**:
- `cli` - Claude Code CLI
- `api_key` - Manual API key
- `none` - Not authenticated

---

## Error Handling

### Authentication Errors

**401 Unauthorized**:
```json
{
  "success": false,
  "error": "Authentication required",
  "code": "AUTH_REQUIRED"
}
```

**Causes**:
- No API key found
- Invalid API key
- API key expired

**Solutions**:
1. Authenticate Claude Code CLI: `claude auth login`
2. Set `ANTHROPIC_API_KEY` environment variable
3. Add API key to Settings UI

### Rate Limiting

**429 Too Many Requests**:
```json
{
  "success": false,
  "error": "Rate limit exceeded",
  "code": "RATE_LIMIT",
  "retryAfter": 60
}
```

**Mitigation**:
- Reduce concurrent executions (`maxConcurrency`)
- Use auto mode queue
- Upgrade API plan

---

## Security Best Practices

### API Keys

✅ **DO**:
- Use Claude Code CLI authentication
- Store in environment variables
- Use different keys for dev/prod
- Rotate keys periodically

❌ **DON'T**:
- Commit keys to git
- Share keys in plain text
- Use production keys in development
- Store in client-side code

### Server API Key

✅ **DO**:
- Use strong random keys (32+ characters)
- Store in environment variable
- Enable for production deployments

❌ **DON'T**:
- Use simple/guessable keys
- Commit to git
- Reuse keys across environments

### Path Sandboxing

Restrict file operations to approved directories:

```bash
ALLOWED_ROOT_DIRECTORY=/approved/projects/path
```

**Effect**: All file operations outside this path return 403 Forbidden

---

## Troubleshooting

### "No authentication found"

**Symptoms**: Features requiring Claude API don't work

**Solutions**:
1. Run `claude auth login` to authenticate CLI
2. Set `ANTHROPIC_API_KEY` environment variable
3. Add API key in Settings → Credentials

### "Invalid API key"

**Symptoms**: 401 errors when calling Claude API

**Solutions**:
1. Verify API key is correct
2. Check API key hasn't expired
3. Re-authenticate CLI: `claude auth logout && claude auth login`

### WebSocket authentication failed

**Symptoms**: WebSocket connection rejected

**Solutions**:
1. Ensure HTTP session established first
2. Check CORS configuration
3. Verify WebSocket token not expired

---

## Related Documentation

- [Settings API](api-contracts/settings-api.md) - Manage credentials
- [Agent API](api-contracts/agent-api.md) - Using authenticated agents
- [WebSocket Events](websocket-events.md) - Real-time communication

## Sources

- apps/server/src/lib/auth.ts
- apps/server/src/lib/cli-detection.ts
- apps/server/src/providers/
- apps/server/src/routes/auth/
