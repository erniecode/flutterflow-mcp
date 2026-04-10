/**
 * Project configuration tools: theme, app state, settings, integrations
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as api from "../api/flutterflow.js";
import * as cache from "../utils/cache.js";

function getFileContent(projectId: string, fileKey: string): Promise<string | null> {
  const cached = cache.cacheRead(projectId, fileKey);
  if (cached) return Promise.resolve(cached);
  return api.getProjectYamls(projectId, [fileKey]).then((yamls) => {
    const content = yamls[fileKey] ?? null;
    if (content) cache.cacheWrite(projectId, fileKey, content);
    return content;
  });
}

export function registerConfigTools(server: McpServer) {
  // Get theme configuration
  server.tool(
    "get_theme",
    "Get the theme configuration (colors, typography, breakpoints) for a project",
    { projectId: z.string() },
    async ({ projectId }) => {
      const keys = cache.cacheListKeys(projectId).filter(
        (k) => k.startsWith("theme") || k.startsWith("design-system") || k.startsWith("style")
      );
      if (!keys.length) {
        return { content: [{ type: "text", text: "No theme files found in cache. Run sync_project first." }] };
      }
      const results: string[] = [];
      for (const key of keys) {
        const content = cache.cacheRead(projectId, key);
        if (content) results.push(`### ${key}\n\`\`\`yaml\n${content}\n\`\`\``);
      }
      return { content: [{ type: "text", text: `## Theme\n\n${results.join("\n\n")}` }] };
    }
  );

  // Get app state variables
  server.tool(
    "get_app_state",
    "Get the global app state variables defined in the project",
    { projectId: z.string() },
    async ({ projectId }) => {
      const keys = cache.cacheListKeys(projectId).filter(
        (k) => k.includes("app-state") || k.includes("appState")
      );
      const results: string[] = [];
      for (const key of keys) {
        const content = cache.cacheRead(projectId, key);
        if (content) results.push(`### ${key}\n\`\`\`yaml\n${content}\n\`\`\``);
      }
      return {
        content: [{ type: "text", text: results.length ? `## App State\n\n${results.join("\n\n")}` : "No app state files found. Run sync_project first." }],
      };
    }
  );

  // Get general project settings
  server.tool(
    "get_settings",
    "Get general project settings and configuration",
    { projectId: z.string() },
    async ({ projectId }) => {
      const keys = cache.cacheListKeys(projectId).filter(
        (k) => k.includes("setting") || k.includes("config") || k.includes("general")
      );
      const results: string[] = [];
      for (const key of keys) {
        const content = cache.cacheRead(projectId, key);
        if (content) results.push(`### ${key}\n\`\`\`yaml\n${content}\n\`\`\``);
      }
      return {
        content: [{ type: "text", text: results.length ? `## Settings\n\n${results.join("\n\n")}` : "No settings files found. Run sync_project first." }],
      };
    }
  );

  // Get API endpoints defined in the project
  server.tool(
    "get_api_endpoints",
    "List REST API endpoints/calls defined in the FlutterFlow project",
    { projectId: z.string() },
    async ({ projectId }) => {
      const keys = cache.cacheListKeys(projectId).filter(
        (k) => k.includes("api") || k.includes("endpoint")
      );
      const results: string[] = [];
      for (const key of keys) {
        const content = cache.cacheRead(projectId, key);
        if (content) results.push(`### ${key}\n\`\`\`yaml\n${content}\n\`\`\``);
      }
      return {
        content: [{ type: "text", text: results.length ? `## API Endpoints\n\n${results.join("\n\n")}` : "No API endpoint files found. Run sync_project first." }],
      };
    }
  );

  // Get data models (structs, enums, Firestore collections)
  server.tool(
    "get_data_models",
    "Get data models, structs, enums, and database collections defined in the project",
    { projectId: z.string() },
    async ({ projectId }) => {
      const keys = cache.cacheListKeys(projectId).filter(
        (k) =>
          k.includes("data") ||
          k.includes("struct") ||
          k.includes("enum") ||
          k.includes("firestore") ||
          k.includes("supabase") ||
          k.includes("collection")
      );
      const results: string[] = [];
      for (const key of keys) {
        const content = cache.cacheRead(projectId, key);
        if (content) results.push(`### ${key}\n\`\`\`yaml\n${content}\n\`\`\``);
      }
      return {
        content: [{ type: "text", text: results.length ? `## Data Models\n\n${results.join("\n\n")}` : "No data model files found. Run sync_project first." }],
      };
    }
  );

  // Get custom code (actions, functions, widgets)
  server.tool(
    "get_custom_code",
    "Get custom actions, functions, and widgets defined in the project",
    { projectId: z.string() },
    async ({ projectId }) => {
      const keys = cache.cacheListKeys(projectId).filter(
        (k) =>
          k.includes("custom") ||
          k.includes("action") ||
          k.includes("function") ||
          k.includes("widget")
      );
      const results: string[] = [];
      for (const key of keys) {
        const content = cache.cacheRead(projectId, key);
        if (content) results.push(`### ${key}\n\`\`\`yaml\n${content}\n\`\`\``);
      }
      return {
        content: [{ type: "text", text: results.length ? `## Custom Code\n\n${results.join("\n\n")}` : "No custom code files found. Run sync_project first." }],
      };
    }
  );
}
