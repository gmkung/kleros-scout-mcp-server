# Quick Start: Deploy to Render.com (Free)

Deploy your Kleros MCP Server to the internet in 5 minutes for **FREE**.

## Prerequisites

- GitHub account
- Render.com account (sign up at [render.com](https://render.com))

## Step 1: Push to GitHub

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit"

# Create GitHub repo and push (if you have GitHub CLI)
gh repo create kleros-mcp-server --public --source=. --push

# Or manually:
# 1. Create a new repo on GitHub
# 2. Add remote: git remote add origin https://github.com/yourusername/kleros-mcp-server.git
# 3. Push: git push -u origin main
```

## Step 2: Deploy on Render

1. Go to [dashboard.render.com](https://dashboard.render.com)

2. Click **"New +"** → **"Web Service"**

3. Connect your GitHub repository

4. Configure the service:
   - **Name**: `kleros-mcp-server` (or whatever you prefer)
   - **Environment**: `Node`
   - **Region**: Choose closest to you
   - **Branch**: `main`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start:http`
   - **Instance Type**: `Free`

5. Click **"Advanced"** and add Environment Variables:
   ```
   PORT=3000
   HOST=0.0.0.0
   ALLOWED_ORIGINS=*
   ```

6. Click **"Create Web Service"**

7. Wait 2-3 minutes for deployment to complete

## Step 3: Get Your URL

Once deployed, Render will show your URL at the top:
```
https://kleros-mcp-server.onrender.com
```

Test it:
```bash
curl https://kleros-mcp-server.onrender.com/health
```

## Step 4: Configure Claude Desktop

Update your Claude Desktop config:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`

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

## Step 5: Restart Claude Desktop

Close and reopen Claude Desktop to load the new configuration.

## Test It!

In Claude Desktop, try:
> "Query address tags for 0xE592427A0AEce92De3Edee1F18E0157C05861564 on Ethereum"

You should see Claude using the `kleros_query_address_tags` tool!

## Free Tier Limitations

- **Spin down**: Server sleeps after 15 minutes of inactivity
- **Wake up time**: ~50 seconds on first request after sleep
- **Hours**: 750 free hours per month
- **RAM**: 512 MB

This is perfect for personal use or sharing with a small team!

## Next Steps

- Add API key authentication: See [DEPLOYMENT.md](DEPLOYMENT.md#using-with-api-key)
- Configure allowed origins for security
- Monitor usage in Render dashboard
- Share your URL with others!

## Troubleshooting

**Server won't start?**
- Check Render logs for errors
- Verify environment variables are set
- Ensure build command completed successfully

**Claude can't connect?**
- Test the `/health` endpoint in your browser
- Verify URL in Claude config (must end with `/mcp`)
- Check CORS is configured correctly

**Slow response?**
- First request after sleep takes ~50s (normal on free tier)
- Consider upgrading to paid tier ($7/mo) for always-on

## Cost to Upgrade

If you outgrow the free tier:
- **Starter**: $7/month (always on, 512 MB RAM)
- **Standard**: $25/month (2 GB RAM, better performance)

---

**That's it!** Your MCP server is now accessible from anywhere. 🎉
