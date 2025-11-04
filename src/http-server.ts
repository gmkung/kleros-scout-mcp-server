#!/usr/bin/env node

/**
 * Kleros MCP HTTP Server
 *
 * Remote-accessible MCP server using Streamable HTTP transport
 * Supports both POST (JSON-RPC) and GET (SSE) methods
 */

import { createServer, IncomingMessage, ServerResponse } from 'http';
import { randomUUID } from 'crypto';
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { queryAddressTagsToolConfig, queryAddressTags } from "./tools/query-address-tags.js";

// Configuration from environment variables
const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '0.0.0.0';
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS?.split(',') || ['*'];
const API_KEY = process.env.API_KEY; // Optional API key for authentication

/**
 * Validate API key if configured
 */
function validateApiKey(req: IncomingMessage): boolean {
  if (!API_KEY) return true; // No API key required

  const authHeader = req.headers['authorization'];
  if (!authHeader) return false;

  const token = authHeader.replace(/^Bearer\s+/i, '');
  return token === API_KEY;
}

/**
 * Handle CORS
 */
function setCORSHeaders(req: IncomingMessage, res: ServerResponse): void {
  const origin = req.headers.origin;

  if (origin) {
    if (ALLOWED_ORIGINS.includes('*')) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    } else if (ALLOWED_ORIGINS.some(allowed => origin.includes(allowed))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    }
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Mcp-Session-Id');
  res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
}

/**
 * Main function to start the HTTP server
 */
async function main(): Promise<void> {
  console.log("=".repeat(60));
  console.log("Kleros MCP HTTP Server");
  console.log("=".repeat(60));
  console.log(`Version: 1.0.0`);
  console.log(`Port: ${PORT}`);
  console.log(`Host: ${HOST}`);
  console.log(`Allowed Origins: ${ALLOWED_ORIGINS.join(', ')}`);
  console.log(`API Key Auth: ${API_KEY ? 'Enabled' : 'Disabled'}`);
  console.log("");
  console.log("Available tools:");
  console.log("  - kleros_query_address_tags: Query address tags from Kleros Scout API");
  console.log("=".repeat(60));
  console.log("");

  // Create a single MCP server instance
  const mcpServer = new McpServer({
    name: "kleros-mcp-server",
    version: "1.0.0"
  });

  // Register tools
  mcpServer.registerTool(
    "kleros_query_address_tags",
    queryAddressTagsToolConfig,
    queryAddressTags
  );

  // Create a single transport instance with session management
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: () => randomUUID(),
    onsessioninitialized: (id: string) => {
      console.log(`[${new Date().toISOString()}] Session initialized: ${id}`);
    },
    onsessionclosed: (id: string) => {
      console.log(`[${new Date().toISOString()}] Session closed: ${id}`);
    },
    allowedOrigins: ALLOWED_ORIGINS.includes('*') ? undefined : ALLOWED_ORIGINS,
    enableDnsRebindingProtection: !ALLOWED_ORIGINS.includes('*'),
  });

  // Connect MCP server to transport
  await mcpServer.connect(transport);

  // Create HTTP server
  const httpServer = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);

    // Set CORS headers
    setCORSHeaders(req, res);

    // Handle OPTIONS preflight
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // Health check endpoint
    if (url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: 'ok',
        server: 'kleros-mcp-server',
        version: '1.0.0',
        timestamp: new Date().toISOString()
      }));
      return;
    }

    // MCP endpoint
    if (url.pathname === '/mcp' || url.pathname === '/') {
      // Validate API key if configured
      if (!validateApiKey(req)) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          error: 'Unauthorized',
          message: 'Invalid or missing API key'
        }));
        return;
      }

      try {
        // Parse request body for POST/DELETE requests
        let body: unknown = undefined;
        if (req.method === 'POST' || req.method === 'DELETE') {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(chunk as Buffer);
          }
          const bodyText = Buffer.concat(chunks).toString('utf-8');
          if (bodyText) {
            body = JSON.parse(bodyText);
          }
        }

        // Handle the request with the transport
        await transport.handleRequest(req, res, body);

        console.log(`[${new Date().toISOString()}] ${req.method} ${url.pathname} - Session: ${transport.sessionId || 'none'}`);
      } catch (error) {
        console.error(`[${new Date().toISOString()}] Error handling MCP request:`, error);
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            error: 'Internal Server Error',
            message: error instanceof Error ? error.message : 'Unknown error'
          }));
        }
      }
      return;
    }

    // 404 for other paths
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      error: 'Not Found',
      message: 'Use /mcp for MCP protocol endpoint or /health for health check'
    }));
  });

  // Start listening
  httpServer.listen(PORT, HOST, () => {
    console.log(`✅ Server is running!`);
    console.log(`   MCP Endpoint: http://${HOST}:${PORT}/mcp`);
    console.log(`   Health Check: http://${HOST}:${PORT}/health`);
    console.log("");
    console.log("Press Ctrl+C to stop the server");
  });

  // Handle shutdown gracefully
  process.on('SIGINT', () => {
    console.log("\n\nShutting down server...");
    httpServer.close(() => {
      console.log("Server stopped");
      process.exit(0);
    });
  });
}

// Run the server
main().catch((error) => {
  console.error("Fatal error starting server:", error);
  process.exit(1);
});
