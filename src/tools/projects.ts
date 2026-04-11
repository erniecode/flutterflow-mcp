/**
 * Project management tools: list, sync, search files
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as api from "../api/flutterflow.js";
import * as cache from "../utils/cache.js";

export function registerProjectTools(server: McpServer) {
  // List all projects accessible to the user
  server.tool(
    "list_projects",
    "List all FlutterFlow projects accessible with your API token",
    {},
    async () => {
      const projects = (await api.listProjects()).filter((p) => p != null);
      const summary = projects.map((p) => `- **${p.projectName ?? "Unnamed"}** (${p.projectId ?? "no-id"})`).join("\n");
      return {
        content: [{ type: "text", text: projects.length ? `## Your Projects\n\n${summary}` : "No projects found." }],
      };
    }
  );

  // Sync a project's YAML files to local cache
  server.tool(
    "sync_project",
    "Download and cache all YAML files for a FlutterFlow project locally. Run this before exploring a project.",
    { projectId: z.string().describe("The FlutterFlow project ID"), force: z.boolean().default(false).describe("Force re-sync even if already cached") },
    async ({ projectId, force }) => {
      if (!force && cache.isCached(projectId)) {
        const meta = cache.cacheMeta(projectId);
        return {
          content: [{ type: "text", text: `Project already cached (${meta?.fileCount} files, synced ${meta?.syncedAt}). Use force=true to re-sync.` }],
        };
      }

      const yamls = await api.getProjectYamls(projectId);
      cache.cacheWriteBulk(projectId, yamls);
      const count = Object.keys(yamls).length;
      return {
        content: [{ type: "text", text: `Synced ${count} YAML files for project ${projectId}.` }],
      };
    }
  );

  // List all YAML file keys in a project
  server.tool(
    "list_files",
    "List all YAML file keys in a FlutterFlow project (from API)",
    { projectId: z.string().describe("The FlutterFlow project ID") },
    async ({ projectId }) => {
      const files = await api.listPartitionedFileNames(projectId);
      return {
        content: [{ type: "text", text: `## Files (${files.length})\n\n${files.map((f) => `- ${f}`).join("\n")}` }],
      };
    }
  );

  // Search cached files by name pattern
  server.tool(
    "search_files",
    "Search cached YAML file keys by prefix (e.g. 'page/', 'api-endpoint/')",
    { projectId: z.string(), prefix: z.string().describe("Prefix to filter file keys (e.g. 'page/', 'component/')") },
    async ({ projectId, prefix }) => {
      const keys = cache.cacheListKeys(projectId, prefix);
      if (!keys.length) {
        return { content: [{ type: "text", text: `No cached files matching prefix "${prefix}". Run sync_project first.` }] };
      }
      return {
        content: [{ type: "text", text: `## Matching files (${keys.length})\n\n${keys.map((k) => `- ${k}`).join("\n")}` }],
      };
    }
  );
}
