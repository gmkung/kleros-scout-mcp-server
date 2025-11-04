#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { queryAddressTagsToolConfig, queryAddressTags } from "./tools/query-address-tags.js";

/**
 * Kleros MCP Server
 * 
 * Provides tools for querying address tags from Kleros Scout API
 */

// Create MCP server instance
const server = new McpServer({
  name: "kleros-mcp-server",
  version: "1.0.0"
});

// Register the query address tags tool
server.registerTool(
  "kleros_query_address_tags",
  queryAddressTagsToolConfig,
  queryAddressTags
);

/**
 * Main function to start the server
 */
async function main(): Promise<void> {
  // Log to stderr (stdout is used for MCP protocol messages)
  console.error("Kleros MCP Server starting...");
  console.error("Server name: kleros-mcp-server");
  console.error("Version: 1.0.0");
  console.error("");
  console.error("Available tools:");
  console.error("  - kleros_query_address_tags: Query address tags from Kleros Scout API");
  console.error("");

  // Create stdio transport
  const transport = new StdioServerTransport();

  // Connect server to transport
  await server.connect(transport);

  console.error("Kleros MCP server running via stdio");
  console.error("Waiting for requests...");
}

// Run the server
main().catch((error) => {
  console.error("Fatal error starting server:", error);
  process.exit(1);
});
