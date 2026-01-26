# Troubleshooting Guide

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis + common issues -->
<!-- Status: generated -->

## Overview

This guide helps you diagnose and resolve common issues when using Automaker.

## Quick Diagnostics

### Health Check

```bash
# Check server is running
curl http://localhost:3008/api/health

# Check API authentication
curl -H "Authorization: Bearer $ANTHROPIC_API_KEY" \
  http://localhost:3008/api/projects

# Check git version
git --version  # Should be ≥ 2.25

# Check Node version
node --version  # Should be ≥ 20
```

### Common Commands

```bash
# Restart development servers
npm run dev:web

# Rebuild packages
npm run build:packages

# Clear node_modules and reinstall
rm -rf node_modules
npm install

# Check for port conflicts
lsof -i :3007  # UI port
lsof -i :3008  # Server port
```

## Authentication Issues

### API Key Not Working

**Symptom**: "Invalid API key" or "Unauthorized" errors

**Diagnosis**:
```bash
# Check credentials file exists
cat data/credentials.json

# Check environment variable
echo $ANTHROPIC_API_KEY

# Test API key directly
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-3-5-sonnet-20241022",
    "max_tokens": 10,
    "messages": [{"role": "user", "content": "Hi"}]
  }'
```

**Solutions**:

1. **Set API Key in UI**:
   - Settings → API Keys
   - Enter valid Anthropic API key
   - Click Save

2. **Set Environment Variable**:
   ```bash
   export ANTHROPIC_API_KEY='sk-ant-api03-...'
   npm run dev:web
   ```

3. **Use Claude Code CLI Auth**:
   ```bash
   claude auth login
   # Automaker will use these credentials
   ```

4. **Check API Key Format**:
   - Should start with `sk-ant-api03-`
   - No spaces or newlines
   - Not expired

### API Rate Limits

**Symptom**: "Rate limit exceeded" errors

**Solution**:
```typescript
// Adjust in Settings → Defaults
maxConcurrency: 1  // Reduce concurrent agents

// Or wait and retry
// Anthropic rate limits: https://docs.anthropic.com/en/api/rate-limits
```

### API Key Quota Exceeded

**Symptom**: "Insufficient quota" errors

**Solution**:
1. Check usage at https://console.anthropic.com/settings/usage
2. Add credits or upgrade plan
3. Temporarily use lower-cost model (Haiku)

## Git and Worktree Issues

### Worktree Creation Fails

**Symptom**: "Failed to create worktree" error

**Diagnosis**:
```bash
# Check if directory is a git repo
git status

# Check for uncommitted changes
git status --porcelain

# Check git version
git --version  # Must be ≥ 2.25

# Check disk space
df -h
```

**Solutions**:

1. **Not a Git Repo**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   ```

2. **Uncommitted Changes**:
   ```bash
   # Commit or stash changes
   git add .
   git commit -m "WIP"
   # OR
   git stash
   ```

3. **Disk Space Full**:
   ```bash
   # Free up space
   # Clean up old worktrees
   git worktree prune
   ```

4. **Git Version Too Old**:
   ```bash
   # Update git
   # macOS
   brew upgrade git

   # Ubuntu
   sudo apt update && sudo apt install git
   ```

### Worktree Permission Issues

**Symptom**: "Permission denied" when creating/deleting worktrees

**Solution**:
```bash
# Check file permissions
ls -la .automaker/worktrees/

# Fix permissions
chmod -R u+w .automaker/worktrees/

# If owned by root, change owner
sudo chown -R $USER:$USER .automaker/
```

### Stale Worktrees

**Symptom**: Worktree exists but feature was deleted

**Solution**:
```bash
# List all worktrees
git worktree list

# Remove stale worktrees
git worktree prune

# Or remove specific worktree
git worktree remove .automaker/worktrees/{featureId}

# Force remove if has changes
git worktree remove --force .automaker/worktrees/{featureId}
```

## Server and Connection Issues

### Port Already in Use

**Symptom**: "EADDRINUSE: address already in use :::3008"

**Diagnosis**:
```bash
# Find process using port
# macOS/Linux
lsof -i :3008

# Windows
netstat -ano | findstr :3008
```

**Solutions**:

1. **Kill Existing Process**:
   ```bash
   # macOS/Linux
   lsof -ti:3008 | xargs kill -9

   # Windows
   taskkill /PID <PID> /F
   ```

2. **Use Different Port**:
   ```bash
   PORT=3009 npm run dev:web
   ```

3. **Check for Orphaned Process**:
   ```bash
   # Kill all node processes (careful!)
   pkill -f node
   ```

### WebSocket Connection Failed

**Symptom**: UI shows "Disconnected" or WebSocket errors in console

**Diagnosis**:
```bash
# Check server is running
curl http://localhost:3008/api/health

# Check WebSocket endpoint
wscat -c ws://localhost:3008
```

**Solutions**:

1. **Restart Server**:
   ```bash
   # Stop server (Ctrl+C)
   # Restart
   npm run dev:web
   ```

2. **Check Firewall**:
   ```bash
   # Disable firewall temporarily (macOS)
   sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setglobalstate off

   # Re-enable after testing
   sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setglobalstate on
   ```

3. **Proxy Issues**:
   - If behind corporate proxy, WebSocket may be blocked
   - Use HTTPS/WSS or configure proxy exception

### Server Won't Start

**Symptom**: Server crashes on startup

**Diagnosis**:
```bash
# Check for detailed error
NODE_ENV=development npm run dev:web

# Check server logs
cat server.log  # If logging to file

# Test server directly
cd apps/server
npm run dev
```

**Common Causes**:

1. **Missing Dependencies**:
   ```bash
   npm install
   npm run build:packages
   ```

2. **Invalid Settings File**:
   ```bash
   # Check settings.json is valid JSON
   cat data/settings.json | jq .

   # If invalid, rename/delete
   mv data/settings.json data/settings.json.bak
   # Server will create default on startup
   ```

3. **File Permission Issues**:
   ```bash
   chmod -R u+w data/
   ```

## Feature Execution Issues

### Feature Stuck in "In Progress"

**Symptom**: Feature shows "running" but no updates for long time

**Diagnosis**:
```bash
# Check server logs for errors
# Look for agent errors or API failures

# Check API quota
curl https://console.anthropic.com/settings/usage
```

**Solutions**:

1. **Network Issue**:
   ```bash
   # Test internet connectivity
   ping api.anthropic.com

   # Check for proxy issues
   echo $HTTP_PROXY
   echo $HTTPS_PROXY
   ```

2. **API Timeout**:
   - Large features may take time
   - Check server logs for progress
   - Wait for completion or timeout

3. **Stop and Restart**:
   - Click "Stop" on feature
   - Move back to Backlog
   - Try again with clearer description

### Agent Not Following Instructions

**Symptom**: Agent does something different than requested

**Solutions**:

1. **Improve Description**:
   - Be more specific
   - Add acceptance criteria
   - Include examples
   - Reference context files

2. **Use Higher Planning Mode**:
   - Switch from Skip to Spec
   - Review plan before execution
   - Provide feedback on plan

3. **Add Context Files**:
   ```bash
   # Add project-specific instructions
   # .automaker/context/CLAUDE.md
   ```

### Tests Failing After Agent Execution

**Symptom**: Agent completes but tests fail

**Solutions**:

1. **Request Changes**:
   - Click "Request Changes"
   - Describe test failures
   - Agent will iterate

2. **Manual Fix**:
   ```bash
   # Fix in worktree
   cd .automaker/worktrees/{featureId}
   # Edit files
   git add .
   git commit -m "fix: test failures"
   # Approve feature
   ```

3. **Check Test Environment**:
   - Tests may need environment setup
   - Database, API keys, etc.

## UI and Frontend Issues

### UI Not Loading

**Symptom**: Blank page or loading spinner forever

**Diagnosis**:
```bash
# Check browser console (F12)
# Look for JavaScript errors

# Check UI dev server
curl http://localhost:3007

# Check server API
curl http://localhost:3008/api/health
```

**Solutions**:

1. **Rebuild UI**:
   ```bash
   npm run build
   ```

2. **Clear Browser Cache**:
   - Hard refresh: Ctrl+Shift+R (Windows/Linux) or Cmd+Shift+R (macOS)
   - Or clear browser cache completely

3. **Check Console Errors**:
   - Look for CORS errors
   - Check API hostname configuration

### Keyboard Shortcuts Not Working

**Symptom**: Pressing shortcuts has no effect

**Solutions**:

1. **Check Focus**:
   - Shortcuts only work when not in text input
   - Click outside input fields

2. **Check Customization**:
   - Settings → Keyboard Shortcuts
   - Verify shortcuts are set
   - Check for conflicts

3. **Reset to Defaults**:
   - Settings → Keyboard Shortcuts → Reset All

### Theme Not Applying

**Symptom**: Theme changes don't take effect

**Solutions**:

1. **Hard Refresh**:
   ```bash
   # Browser
   Ctrl+Shift+R or Cmd+Shift+R

   # Electron
   Restart app
   ```

2. **Clear Settings**:
   ```bash
   # Backup first
   cp data/settings.json data/settings.json.bak

   # Edit or delete theme field
   # Server will use default
   ```

## Build and Installation Issues

### npm install Fails

**Symptom**: Errors during `npm install`

**Solutions**:

1. **Clear Cache**:
   ```bash
   npm cache clean --force
   rm -rf node_modules package-lock.json
   npm install
   ```

2. **Node Version**:
   ```bash
   # Check version
   node --version  # Should be ≥ 20

   # Use nvm to switch
   nvm install 20
   nvm use 20
   ```

3. **Network Issues**:
   ```bash
   # Use different registry
   npm install --registry=https://registry.npmjs.org/

   # Or configure proxy
   npm config set proxy http://proxy.company.com:8080
   npm config set https-proxy http://proxy.company.com:8080
   ```

### Build Fails

**Symptom**: `npm run build` errors

**Solutions**:

1. **Build Packages First**:
   ```bash
   npm run build:packages
   npm run build
   ```

2. **TypeScript Errors**:
   ```bash
   # Check for type errors
   npm run lint

   # Fix or suppress
   # Add // @ts-ignore if necessary
   ```

3. **Memory Issues**:
   ```bash
   # Increase Node memory
   NODE_OPTIONS=--max-old-space-size=4096 npm run build
   ```

### Electron Build Fails

**Symptom**: `npm run build:electron` errors

**Solutions**:

1. **Platform Requirements**:
   - macOS builds require macOS
   - Windows builds require Windows (or Wine)
   - Check electron-builder docs

2. **Missing Dependencies**:
   ```bash
   # macOS
   brew install wine

   # Ubuntu
   sudo apt install wine
   ```

3. **Code Signing Issues**:
   ```bash
   # Skip code signing for testing
   CSC_IDENTITY_AUTO_DISCOVERY=false npm run build:electron
   ```

## Data and Storage Issues

### Settings Not Persisting

**Symptom**: Settings reset after restart

**Diagnosis**:
```bash
# Check settings file
cat data/settings.json

# Check file permissions
ls -la data/settings.json
```

**Solutions**:

1. **File Permissions**:
   ```bash
   chmod 644 data/settings.json
   ```

2. **Disk Full**:
   ```bash
   df -h
   # Free up space
   ```

3. **Check DATA_DIR**:
   ```bash
   # Verify DATA_DIR environment variable
   echo $DATA_DIR

   # If set, check that directory
   ls -la $DATA_DIR
   ```

### Features Not Loading

**Symptom**: Board shows no features, but files exist

**Diagnosis**:
```bash
# Check features directory
ls -la .automaker/features/

# Check feature.json files
cat .automaker/features/*/feature.json | jq .
```

**Solutions**:

1. **Invalid JSON**:
   ```bash
   # Validate each feature.json
   for f in .automaker/features/*/feature.json; do
     echo "Checking $f"
     jq . "$f" || echo "Invalid JSON: $f"
   done
   ```

2. **File Permissions**:
   ```bash
   chmod -R u+r .automaker/features/
   ```

3. **Reload Project**:
   - Close project
   - Reopen project
   - Features should reload

## Performance Issues

### Slow UI Performance

**Symptom**: UI is laggy or unresponsive

**Solutions**:

1. **Too Many Features**:
   - Archive old features
   - Delete unused features
   - Split project into multiple projects

2. **Large Context Files**:
   ```bash
   # Check context size
   du -sh .automaker/context/

   # Reduce to < 5MB total
   ```

3. **Browser Extensions**:
   - Disable browser extensions
   - Try in incognito mode

### Agent Execution Slow

**Symptom**: Agent takes very long to complete

**Solutions**:

1. **Use Faster Model**:
   - Haiku instead of Opus
   - Reduce thinking level

2. **Simplify Feature**:
   - Break into smaller features
   - Reduce scope

3. **Network Latency**:
   - Check internet speed
   - Use VPN if in restricted region

## Getting More Help

### Enable Debug Logging

```bash
# Set server log level to debug
# Settings → Advanced → Server Log Level → debug

# Or via environment
DEBUG=* npm run dev:web
```

### Collect Diagnostics

```bash
# System info
node --version
npm --version
git --version
uname -a

# Server logs (last 100 lines)
tail -100 server.log

# Settings (sensitive data removed)
cat data/settings.json | jq 'del(.apiKeys)'

# Feature count
find .automaker/features -name "feature.json" | wc -l
```

### Report Issues

When reporting issues, include:

1. **Error message** (exact text or screenshot)
2. **Steps to reproduce**
3. **System info** (OS, Node version, git version)
4. **Logs** (server console output)
5. **Configuration** (relevant settings, no API keys)

**GitHub Issues**: https://github.com/AutoMaker-Org/automaker/issues

### Community Support

**Discussions**: https://github.com/AutoMaker-Org/automaker/discussions

**Discord** (if available): Link in README

## Related Documentation

- [Getting Started](getting-started.md) - Setup guide
- [Deployment](deployment.md) - Production deployment
- [Configuration](configuration.md) - Settings reference

## Sources

- Common user-reported issues
- Server error handling code
- CLAUDE.md troubleshooting section
