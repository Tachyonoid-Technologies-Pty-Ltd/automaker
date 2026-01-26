# Deployment Guide

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: CLAUDE.md + code-analysis -->
<!-- Status: generated -->

## Overview

Automaker supports three deployment modes:
1. **Web Browser** - Access via localhost (development)
2. **Electron Desktop** - Cross-platform desktop application
3. **Docker** - Containerized deployment

## Web Browser Deployment

### Development Mode

**Quick Start**:
```bash
npm run dev:web
```

**What Happens**:
- Server starts on port 3008
- UI dev server starts on port 3007
- Opens http://localhost:3007 in browser
- Hot Module Replacement (HMR) enabled

**Environment Variables**:
```bash
# Server configuration
HOST=0.0.0.0              # Bind to all interfaces
PORT=3008                 # Server port
HOSTNAME=localhost        # Public hostname

# UI configuration
VITE_HOSTNAME=localhost   # API hostname for frontend

# Data storage
DATA_DIR=./data           # Data directory

# Authentication
ANTHROPIC_API_KEY=sk-ant-... # API key
```

### Production Build

**Build Steps**:
```bash
# 1. Build shared packages
npm run build:packages

# 2. Build UI
npm run build

# 3. Build server
npm run build:server
```

**Output**:
```
dist/
├── ui/           # Static frontend assets
└── server/       # Compiled server code
```

**Serve Production**:
```bash
# Serve built files
cd dist/server
node index.js
```

### Web Server Configuration

#### Using Nginx

```nginx
server {
    listen 80;
    server_name automaker.example.com;

    # Frontend static files
    location / {
        root /path/to/automaker/dist/ui;
        try_files $uri $uri/ /index.html;
    }

    # API proxy
    location /api {
        proxy_pass http://localhost:3008;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket proxy
    location /ws {
        proxy_pass http://localhost:3008;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

#### Using Apache

```apache
<VirtualHost *:80>
    ServerName automaker.example.com

    DocumentRoot /path/to/automaker/dist/ui

    # Proxy API requests
    ProxyPass /api http://localhost:3008/api
    ProxyPassReverse /api http://localhost:3008/api

    # WebSocket proxy
    ProxyPass /ws ws://localhost:3008/ws
    ProxyPassReverse /ws ws://localhost:3008/ws

    # Enable WebSocket
    RewriteEngine on
    RewriteCond %{HTTP:Upgrade} websocket [NC]
    RewriteCond %{HTTP:Connection} upgrade [NC]
    RewriteRule ^/?(.*) "ws://localhost:3008/$1" [P,L]
</VirtualHost>
```

### Process Management

#### Using PM2

```bash
# Install PM2
npm install -g pm2

# Start server
pm2 start dist/server/index.js --name automaker

# Start on boot
pm2 startup
pm2 save

# View logs
pm2 logs automaker

# Monitor
pm2 monit
```

**PM2 Ecosystem File** (`ecosystem.config.js`):
```javascript
module.exports = {
  apps: [{
    name: 'automaker',
    script: './dist/server/index.js',
    env: {
      NODE_ENV: 'production',
      PORT: 3008,
      DATA_DIR: '/var/lib/automaker/data',
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
  }]
};
```

Start with:
```bash
pm2 start ecosystem.config.js
```

#### Using systemd

**Service File** (`/etc/systemd/system/automaker.service`):
```ini
[Unit]
Description=Automaker AI Development Studio
After=network.target

[Service]
Type=simple
User=automaker
WorkingDirectory=/opt/automaker
Environment="NODE_ENV=production"
Environment="PORT=3008"
Environment="DATA_DIR=/var/lib/automaker/data"
EnvironmentFile=/etc/automaker/env
ExecStart=/usr/bin/node dist/server/index.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

**Environment File** (`/etc/automaker/env`):
```bash
ANTHROPIC_API_KEY=sk-ant-...
```

**Commands**:
```bash
# Enable service
sudo systemctl enable automaker

# Start service
sudo systemctl start automaker

# Check status
sudo systemctl status automaker

# View logs
sudo journalctl -u automaker -f
```

## Electron Desktop Deployment

### Development Mode

```bash
npm run dev:electron
```

Launches desktop app with DevTools open.

**Without DevTools**:
```bash
npm run dev:electron -- --no-devtools
```

### Production Build

**Build for Current Platform**:
```bash
npm run build:electron
```

**Output**: `dist/` directory with installers

**Build for Specific Platform**:
```bash
# macOS
npm run build:electron:mac

# Windows
npm run build:electron:win

# Linux
npm run build:electron:linux

# All platforms
npm run build:electron:all
```

### Platform-Specific Builds

#### macOS

**Requirements**:
- macOS or macOS build server
- Apple Developer account (for signing)

**Outputs**:
- `.dmg` - Disk image installer
- `.app` - Application bundle
- `.zip` - Portable archive

**Code Signing**:
```bash
# Set signing identity
export CSC_NAME="Developer ID Application: Your Name"
export CSC_LINK="/path/to/certificate.p12"
export CSC_KEY_PASSWORD="certificate-password"

npm run build:electron:mac
```

**Notarization** (required for macOS 10.15+):
```bash
export APPLE_ID="your-apple-id@email.com"
export APPLE_ID_PASSWORD="app-specific-password"

npm run build:electron:mac
```

#### Windows

**Requirements**:
- Windows or Windows build server
- Code signing certificate (optional but recommended)

**Outputs**:
- `.exe` - NSIS installer
- `.msi` - MSI installer
- `.portable.exe` - Portable executable

**Code Signing**:
```bash
export CSC_LINK="/path/to/certificate.pfx"
export CSC_KEY_PASSWORD="certificate-password"

npm run build:electron:win
```

#### Linux

**Outputs**:
- `.AppImage` - Portable application
- `.deb` - Debian package
- `.rpm` - Red Hat package
- `.snap` - Snap package

**Build**:
```bash
npm run build:electron:linux
```

### Electron Configuration

**Build Config** (`electron-builder.yml`):
```yaml
appId: com.automaker.app
productName: Automaker
directories:
  output: dist
  buildResources: build

mac:
  category: public.app-category.developer-tools
  icon: build/icon.icns

win:
  icon: build/icon.ico
  target:
    - nsis
    - msi
    - portable

linux:
  icon: build/icon.png
  target:
    - AppImage
    - deb
    - rpm
```

### Auto-Update Configuration

**Enable Auto-Updates**:

1. Set up update server (GitHub Releases, S3, etc.)
2. Configure update URL in `electron-builder.yml`
3. Publish releases with versioned artifacts

**Example** (GitHub Releases):
```yaml
publish:
  provider: github
  owner: AutoMaker-Org
  repo: automaker
```

**Check for Updates** (automatic in Automaker):
- Checks on startup
- Notifies user if update available
- Downloads and installs on user approval

## Docker Deployment

### Quick Start

**Using Docker Hub Image** (when available):
```bash
docker pull automaker/automaker:latest

docker run -d \
  --name automaker \
  -p 3007:3007 \
  -p 3008:3008 \
  -v automaker-data:/app/data \
  -e ANTHROPIC_API_KEY=sk-ant-... \
  automaker/automaker:latest
```

### Build Custom Image

**Dockerfile** (example):
```dockerfile
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY apps/server/package*.json ./apps/server/
COPY apps/ui/package*.json ./apps/ui/
COPY libs/*/package*.json ./libs/

# Install dependencies
RUN npm ci

# Copy source
COPY . .

# Build
RUN npm run build:packages
RUN npm run build
RUN npm run build:server

# Expose ports
EXPOSE 3007 3008

# Set environment
ENV NODE_ENV=production
ENV DATA_DIR=/app/data

# Start server
CMD ["node", "dist/server/index.js"]
```

**Build and Run**:
```bash
# Build image
docker build -t automaker:latest .

# Run container
docker run -d \
  --name automaker \
  -p 3007:3007 \
  -p 3008:3008 \
  -v automaker-data:/app/data \
  -v /path/to/projects:/projects \
  -e ANTHROPIC_API_KEY=sk-ant-... \
  automaker:latest
```

### Docker Compose

**docker-compose.yml**:
```yaml
version: '3.8'

services:
  automaker:
    image: automaker:latest
    container_name: automaker
    ports:
      - "3007:3007"
      - "3008:3008"
    volumes:
      - automaker-data:/app/data
      - /path/to/projects:/projects
    environment:
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - NODE_ENV=production
      - DATA_DIR=/app/data
    restart: unless-stopped

volumes:
  automaker-data:
```

**Usage**:
```bash
# Start
docker-compose up -d

# Stop
docker-compose down

# View logs
docker-compose logs -f

# Restart
docker-compose restart
```

### Volume Mounts

**Data Directory**:
```bash
-v automaker-data:/app/data
```
Persists settings, credentials, sessions

**Projects**:
```bash
-v /path/to/projects:/projects
```
Access host projects from container

**Worktrees**:
Git worktrees work within project volume mounts

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `ANTHROPIC_API_KEY` | Yes | - | Anthropic API key |
| `PORT` | No | 3008 | Server port |
| `DATA_DIR` | No | ./data | Data storage directory |
| `NODE_ENV` | No | development | Node environment |
| `ALLOWED_ROOT_DIRECTORY` | No | - | Restrict file access |

### Docker Security

**Run as Non-Root**:
```dockerfile
RUN addgroup -g 1001 automaker
RUN adduser -D -u 1001 -G automaker automaker
USER automaker
```

**Read-Only Filesystem**:
```bash
docker run --read-only \
  -v automaker-data:/app/data:rw \
  ...
```

**Resource Limits**:
```bash
docker run \
  --memory="2g" \
  --cpus="2" \
  ...
```

## Security Considerations

### API Key Protection

**Never Commit**:
```bash
# Add to .gitignore
.env
data/credentials.json
```

**Use Environment Variables**:
```bash
# Production
export ANTHROPIC_API_KEY=sk-ant-...

# Or use secrets management
# AWS Secrets Manager, HashiCorp Vault, etc.
```

### HTTPS/TLS

**Nginx with Let's Encrypt**:
```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d automaker.example.com

# Auto-renewal
sudo certbot renew --dry-run
```

### Firewall Rules

**Allow Only Necessary Ports**:
```bash
# UFW (Ubuntu)
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

**Restrict Server Port**:
```bash
# Don't expose 3008 publicly
# Only accessible via reverse proxy
```

### Authentication

**Add Authentication Layer** (future enhancement):
- OAuth 2.0
- SAML
- Basic auth via reverse proxy

## Backup Strategy

### What to Backup

**Critical**:
- `DATA_DIR/settings.json`
- `DATA_DIR/credentials.json`
- Project `.automaker/` directories

**Important**:
- `DATA_DIR/agent-sessions/`

### Backup Script

```bash
#!/bin/bash

BACKUP_DIR=/backups/automaker
DATE=$(date +%Y%m%d-%H%M%S)

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup global data
tar -czf $BACKUP_DIR/data-$DATE.tar.gz ./data/

# Backup project data
for project in /projects/*; do
  if [ -d "$project/.automaker" ]; then
    tar -czf $BACKUP_DIR/$(basename $project)-$DATE.tar.gz \
      -C "$project" .automaker/
  fi
done

# Rotate old backups (keep 30 days)
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete
```

**Automated Backups**:
```bash
# Add to crontab
0 2 * * * /path/to/backup.sh
```

## Monitoring

### Health Checks

**HTTP Endpoint**:
```bash
curl http://localhost:3008/api/health
```

**Docker Health Check**:
```dockerfile
HEALTHCHECK --interval=30s --timeout=3s \
  CMD curl -f http://localhost:3008/api/health || exit 1
```

### Logging

**Server Logs**:
```bash
# Development
npm run dev:web
# Logs to console

# Production with PM2
pm2 logs automaker

# Production with systemd
journalctl -u automaker -f
```

**Log Levels**:
Set via `serverLogLevel` in settings:
- `error` - Errors only
- `warn` - Warnings + errors
- `info` - Info + warnings + errors (default)
- `debug` - Everything

## Scaling Considerations

### Current Limitations

- **Single Server**: Not designed for multi-server deployment
- **File-Based Storage**: No database for distributed access
- **Local Worktrees**: Git operations require local filesystem

### Potential Scaling Approaches

**Vertical Scaling**:
- Increase server resources (CPU, RAM)
- Use faster SSD storage
- Optimize Node.js heap size

**Multi-User**:
- Separate `DATA_DIR` per user
- Reverse proxy with path-based routing
- Session affinity (sticky sessions)

## Related Documentation

- [Getting Started](getting-started.md) - Initial setup
- [Configuration](configuration.md) - Environment variables
- [Troubleshooting](troubleshooting.md) - Common issues

## Sources

- CLAUDE.md (Common commands, environment variables)
- package.json (Build scripts)
- Electron builder configuration
- Docker deployment patterns
