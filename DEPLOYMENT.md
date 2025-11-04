# Deployment Guide - Kleros MCP Server

This guide covers multiple ways to deploy the Kleros MCP Server remotely, including free hosting options.

## Table of Contents

- [Free Hosting Options](#free-hosting-options)
  - [Render.com (Recommended)](#rendercom-recommended)
  - [Railway.app](#railwayapp)
  - [Fly.io](#flyio)
  - [Google Cloud Run](#google-cloud-run)
- [Paid/Self-Hosted Options](#paidself-hosted-options)
- [Configuration](#configuration)
- [Security Best Practices](#security-best-practices)

---

## Free Hosting Options

### Render.com (Recommended)

**Free Tier**: 750 hours/month, automatic HTTPS, 512 MB RAM

#### Steps:

1. **Create a Render account** at [render.com](https://render.com)

2. **Push your code to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   gh repo create kleros-mcp-server --public --source=. --push
   ```

3. **Create a new Web Service** on Render:
   - Connect your GitHub repository
   - Name: `kleros-mcp-server`
   - Environment: `Node`
   - Build Command: `npm install && npm run build`
   - Start Command: `npm run start:http`

4. **Configure Environment Variables**:
   ```
   PORT=3000
   HOST=0.0.0.0
   ALLOWED_ORIGINS=*
   ```

5. **Deploy**: Render will automatically build and deploy your server

6. **Get your URL**: `https://kleros-mcp-server.onrender.com`

#### Configure in Claude Desktop:

```json
{
  "mcpServers": {
    "kleros-remote": {
      "url": "https://kleros-mcp-server.onrender.com/mcp",
      "transport": "streamable-http"
    }
  }
}
```

**Note**: Free tier spins down after inactivity (takes 50s to wake up on first request)

---

### Railway.app

**Free Tier**: $5 credit/month (usually ~500 hours), automatic HTTPS

#### Steps:

1. **Create a Railway account** at [railway.app](https://railway.app)

2. **Install Railway CLI** (optional):
   ```bash
   npm install -g @railway/cli
   railway login
   ```

3. **Deploy via GitHub**:
   - Click "New Project" → "Deploy from GitHub"
   - Select your repository
   - Railway auto-detects Node.js

4. **Or deploy via CLI**:
   ```bash
   railway init
   railway up
   ```

5. **Configure Environment Variables** in Railway dashboard:
   ```
   PORT=3000
   ALLOWED_ORIGINS=*
   ```

6. **Generate Domain**: Settings → Generate Domain

7. **Get your URL**: `https://kleros-mcp-server.up.railway.app`

---

### Fly.io

**Free Tier**: 3 shared-cpu VMs, 160GB transfer/month, automatic HTTPS

#### Steps:

1. **Install flyctl**:
   ```bash
   # macOS
   brew install flyctl

   # Linux/WSL
   curl -L https://fly.io/install.sh | sh
   ```

2. **Sign up and login**:
   ```bash
   flyctl auth signup
   # or
   flyctl auth login
   ```

3. **Create fly.toml** (already provided in this repo):
   ```toml
   app = "kleros-mcp-server"
   primary_region = "iad"

   [build]
     [build.args]
       NODE_VERSION = "20"

   [env]
     PORT = "8080"
     HOST = "0.0.0.0"
     ALLOWED_ORIGINS = "*"

   [http_service]
     internal_port = 8080
     force_https = true
     auto_stop_machines = true
     auto_start_machines = true
     min_machines_running = 0

     [[http_service.checks]]
       grace_period = "10s"
       interval = "30s"
       method = "GET"
       timeout = "5s"
       path = "/health"
   ```

4. **Launch**:
   ```bash
   flyctl launch
   # Follow prompts, don't add databases
   ```

5. **Deploy**:
   ```bash
   flyctl deploy
   ```

6. **Get your URL**:
   ```bash
   flyctl info
   # URL: https://kleros-mcp-server.fly.dev
   ```

---

### Google Cloud Run

**Free Tier**: 2 million requests/month, 360,000 GB-seconds, automatic HTTPS

#### Steps:

1. **Install Google Cloud SDK**:
   ```bash
   # macOS
   brew install google-cloud-sdk
   ```

2. **Login and setup**:
   ```bash
   gcloud auth login
   gcloud config set project YOUR_PROJECT_ID
   ```

3. **Build and deploy**:
   ```bash
   # Enable Cloud Run API
   gcloud services enable run.googleapis.com

   # Deploy
   gcloud run deploy kleros-mcp-server \
     --source . \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated \
     --set-env-vars="ALLOWED_ORIGINS=*"
   ```

4. **Get your URL**: Cloud Run will output the service URL

---

## Paid/Self-Hosted Options

### DigitalOcean App Platform

**Cost**: Starting at $5/month

```bash
# Install doctl
brew install doctl

# Deploy
doctl apps create --spec .do/app.yaml
```

### AWS (ECS/Fargate or EC2)

See [AWS deployment guide](https://docs.aws.amazon.com/elasticbeanstalk/)

### Heroku

**Cost**: Starting at $5/month (eco dynos)

```bash
heroku create kleros-mcp-server
git push heroku main
```

### Self-Hosted VPS (Any Provider)

```bash
# SSH into your server
ssh user@your-server.com

# Clone and setup
git clone https://github.com/yourusername/kleros-mcp-server.git
cd kleros-mcp-server
npm install
npm run build

# Use PM2 for process management
npm install -g pm2
pm2 start dist/http-server.js --name kleros-mcp-server
pm2 save
pm2 startup

# Setup nginx reverse proxy
sudo nano /etc/nginx/sites-available/kleros-mcp-server
```

Nginx config:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## Configuration

### Environment Variables

Create a `.env` file (see `.env.example`):

```bash
# Required
PORT=3000
HOST=0.0.0.0

# Security
ALLOWED_ORIGINS=https://yourdomain.com
API_KEY=your-secret-key-here

# Or for development
ALLOWED_ORIGINS=*
```

### Using with API Key

If you set an `API_KEY` environment variable, clients must include it:

```json
{
  "mcpServers": {
    "kleros-remote": {
      "url": "https://your-server.com/mcp",
      "transport": "streamable-http",
      "headers": {
        "Authorization": "Bearer your-secret-key-here"
      }
    }
  }
}
```

---

## Security Best Practices

### 1. Always Use HTTPS in Production

All the free hosting options above provide automatic HTTPS. If self-hosting, use Let's Encrypt:

```bash
sudo certbot --nginx -d your-domain.com
```

### 2. Configure ALLOWED_ORIGINS

Never use `*` in production:

```bash
ALLOWED_ORIGINS=https://claude.ai,https://yourdomain.com
```

### 3. Enable API Key Authentication

```bash
API_KEY=$(openssl rand -base64 32)
echo "API_KEY=$API_KEY" >> .env
```

### 4. Rate Limiting

Consider adding rate limiting (example with Express):

```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/mcp', limiter);
```

### 5. Monitor Usage

Most platforms provide built-in monitoring:
- **Render**: Dashboard → Metrics
- **Railway**: Project → Observability
- **Fly.io**: `flyctl logs`
- **Google Cloud Run**: Cloud Console → Logs

---

## Testing Your Deployment

### Health Check

```bash
curl https://your-server.com/health
```

Expected response:
```json
{
  "status": "ok",
  "server": "kleros-mcp-server",
  "version": "1.0.0",
  "timestamp": "2025-11-04T08:00:00.000Z"
}
```

### MCP Endpoint Test

```bash
curl -X POST https://your-server.com/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "2024-11-05",
      "capabilities": {},
      "clientInfo": {"name": "test", "version": "1.0.0"}
    }
  }'
```

---

## Recommended Free Option

**For most users, we recommend [Render.com](https://render.com)** because:

✅ Truly free (750 hours/month)
✅ Automatic HTTPS
✅ GitHub integration
✅ Simple configuration
✅ Good free tier limits
✅ Auto-deploy on git push

**Setup time**: ~5 minutes

---

## Cost Comparison

| Platform | Free Tier | Paid Starting Price | HTTPS | Auto-scale |
|----------|-----------|-------------------|--------|------------|
| **Render** | 750hrs/mo | $7/mo | ✅ | ✅ |
| **Railway** | $5 credit/mo | $5/mo | ✅ | ✅ |
| **Fly.io** | 3 VMs | $1.94/mo per VM | ✅ | ✅ |
| **Cloud Run** | 2M requests/mo | Pay per request | ✅ | ✅ |
| **Heroku** | ❌ | $5/mo | ✅ | ✅ |
| **DigitalOcean** | ❌ | $5/mo | ✅ | ✅ |

---

## Support

For deployment issues:
- Check the [troubleshooting guide](README.md#troubleshooting)
- Open an issue on GitHub
- Join the Kleros Discord: https://discord.gg/kleros

---

## Next Steps

After deploying:

1. Update your Claude Desktop config with the remote URL
2. Test the connection
3. Set up monitoring
4. Consider adding analytics
5. Share with your team!
