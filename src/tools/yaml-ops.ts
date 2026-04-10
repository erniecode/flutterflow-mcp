/**
 * YAML operation tools: get raw YAML, validate, and update
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as api from "../api/flutterflow.js";
import * as cache from "../utils/cache.js";

export function registerYamlTools(server: McpServer) {
  // Get raw YAML for any file key
  server.tool(
    "get_yaml",
    "Get the raw YAML content of any file by its key",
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
      return { content: [{ type: "text", text: content }] };
    }
  );

  // Validate YAML before pushing
  server.tool(
    "validate_yaml",
    "Validate a YAML change before applying it. ALWAYS call this before update_yaml.",
    {
      projectId: z.string(),
      fileKey: z.string().describe("The file key to validate against"),
      fileContent: z.string().describe("The YAML content to validate"),
    },
    async ({ projectId, fileKey, fileContent }) => {
      const result = await api.validateProjectYaml(projectId, fileKey, fileContent);
      if (result.valid) {
        return { content: [{ type: "text", text: "Validation passed. Safe to apply with update_yaml." }] };
      }
      return {
        content: [
          {
            type: "text",
            text: `Validation FAILED:\n\n${result.errors?.map((e) => `- ${e}`).join("\n") ?? "Unknown error"}`,
          },
        ],
      };
    }
  );

  // Update project YAML (the dangerous one)
  server.tool(
    "update_yaml",
    "Push YAML changes to FlutterFlow. WARNING: This modifies your live project and CANNOT be undone. Always validate_yaml first!",
    {
      projectId: z.string(),
      fileKey: z.string().describe("The file key to update"),
      fileContent: z.string().describe("The new YAML content"),
    },
    async ({ projectId, fileKey, fileContent }) => {
      const result = await api.updateProjectByYaml(projectId, {
        [fileKey]: fileContent,
      });

      // Update local cache to stay in sync
      cache.cacheWrite(projectId, fileKey, fileContent);

      return {
        content: [{ type: "text", text: `Updated "${fileKey}" successfully. Local cache updated.` }],
      };
    }
  );

  // Clear local cache
  server.tool(
    "clear_cache",
    "Clear the local cache for a project. Useful if cache is stale.",
    { projectId: z.string() },
    async ({ projectId }) => {
      cache.cacheClear(projectId);
      return { content: [{ type: "text", text: `Cache cleared for project ${projectId}.` }] };
    }
  );
}
