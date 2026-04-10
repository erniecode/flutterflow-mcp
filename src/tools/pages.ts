/**
 * Page and component exploration tools
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as api from "../api/flutterflow.js";
import * as cache from "../utils/cache.js";

export function registerPageTools(server: McpServer) {
  // List all pages in a project
  server.tool(
    "list_pages",
    "List all pages in a FlutterFlow project (reads from cache)",
    { projectId: z.string() },
    async ({ projectId }) => {
      const keys = cache.cacheListKeys(projectId, "page_");
      if (!keys.length) {
        // Fallback: try fetching file names from API
        const allFiles = await api.listPartitionedFileNames(projectId);
        const pages = allFiles.filter((f) => f.startsWith("page/") || f.startsWith("page_"));
        return {
          content: [{ type: "text", text: pages.length ? `## Pages\n\n${pages.map((p) => `- ${p}`).join("\n")}` : "No pages found. Try sync_project first." }],
        };
      }
      return {
        content: [{ type: "text", text: `## Pages (${keys.length})\n\n${keys.map((k) => `- ${k}`).join("\n")}` }],
      };
    }
  );

  // Get a specific page's YAML content
  server.tool(
    "get_page",
    "Get the full YAML content of a specific page or component by file key",
    { projectId: z.string(), fileKey: z.string().describe("The file key (e.g. 'page/HomePage')") },
    async ({ projectId, fileKey }) => {
      // Try cache first
      let content = cache.cacheRead(projectId, fileKey);
      if (!content) {
        // Fetch from API
        const yamls = await api.getProjectYamls(projectId, [fileKey]);
        content = yamls[fileKey] ?? null;
        if (content) {
          cache.cacheWrite(projectId, fileKey, content);
        }
      }
      if (!content) {
        return { content: [{ type: "text", text: `File "${fileKey}" not found.` }] };
      }
      return {
        content: [{ type: "text", text: `## ${fileKey}\n\n\`\`\`yaml\n${content}\n\`\`\`` }],
      };
    }
  );

  // Get a summary of a page (just structure, not full YAML)
  server.tool(
    "get_page_summary",
    "Get a high-level summary of a page's structure from its YAML",
    { projectId: z.string(), fileKey: z.string() },
    async ({ projectId, fileKey }) => {
      let content = cache.cacheRead(projectId, fileKey);
      if (!content) {
        const yamls = await api.getProjectYamls(projectId, [fileKey]);
        content = yamls[fileKey] ?? null;
        if (content) cache.cacheWrite(projectId, fileKey, content);
      }
      if (!content) {
        return { content: [{ type: "text", text: `File "${fileKey}" not found.` }] };
      }

      // Extract key lines for a summary
      const lines = content.split("\n");
      const summaryLines = lines.filter((line) => {
        const trimmed = line.trim();
        return (
          trimmed.startsWith("name:") ||
          trimmed.startsWith("type:") ||
          trimmed.startsWith("route:") ||
          trimmed.startsWith("- type:") ||
          trimmed.startsWith("widget:") ||
          trimmed.startsWith("componentName:") ||
          trimmed.startsWith("pageName:")
        );
      });

      return {
        content: [
          {
            type: "text",
            text: `## Summary of ${fileKey}\n\n\`\`\`yaml\n${summaryLines.join("\n")}\n\`\`\`\n\n_Full file: ${lines.length} lines_`,
          },
        ],
      };
    }
  );
}
