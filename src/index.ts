#!/usr/bin/env node

/**
 * FlutterFlow MCP Server
 * Custom MCP server for managing FlutterFlow projects from Claude Code.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerProjectTools } from "./tools/projects.js";
import { registerPageTools } from "./tools/pages.js";
import { registerConfigTools } from "./tools/config.js";
import { registerYamlTools } from "./tools/yaml-ops.js";
import { registerCliTools } from "./tools/cli.js";

const server = new McpServer({
  name: "flutterflow",
  version: "1.0.0",
});

// Register all tool groups
registerProjectTools(server);
registerPageTools(server);
registerConfigTools(server);
registerYamlTools(server);
registerCliTools(server);

// Start server on stdio transport
const transport = new StdioServerTransport();
await server.connect(transport);
console.error("FlutterFlow MCP server running");
