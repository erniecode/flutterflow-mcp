/**
 * Tools that wrap the FlutterFlow CLI (flutterflow_cli dart package).
 * Adds: export-code, deploy-firebase capabilities.
 * Requires: dart pub global activate flutterflow_cli
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { execFile } from "child_process";
import { promisify } from "util";
import { existsSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const execFileAsync = promisify(execFile);

const DEFAULT_EXPORT_DIR = join(homedir(), "flutterflow-exports");

function getToken(): string {
  const token = process.env.FLUTTERFLOW_API_TOKEN;
  if (!token) throw new Error("FLUTTERFLOW_API_TOKEN not set");
  return token;
}

async function runFlutterFlowCli(args: string[]): Promise<{ stdout: string; stderr: string }> {
  try {
    return await execFileAsync("flutterflow", args, {
      timeout: 300000, // 5 min timeout for exports
      env: { ...process.env, FLUTTERFLOW_API_TOKEN: getToken() },
    });
  } catch (err: unknown) {
    const error = err as { stdout?: string; stderr?: string; message?: string };
    throw new Error(
      `FlutterFlow CLI failed:\n${error.stderr || error.message || "Unknown error"}`
    );
  }
}

export function registerCliTools(server: McpServer) {
  // Check if FlutterFlow CLI is installed
  server.tool(
    "check_cli",
    "Check if the FlutterFlow CLI (flutterflow_cli) is installed and available",
    {},
    async () => {
      try {
        const { stdout } = await execFileAsync("flutterflow", ["--version"]);
        return { content: [{ type: "text", text: `FlutterFlow CLI is installed: ${stdout.trim()}` }] };
      } catch {
        return {
          content: [
            {
              type: "text",
              text: "FlutterFlow CLI is NOT installed.\n\nTo install it, run:\n```\ndart pub global activate flutterflow_cli\n```\n\nMake sure Dart SDK is installed first.",
            },
          ],
        };
      }
    }
  );

  // Export project code
  server.tool(
    "export_code",
    "Export/download the Flutter code from a FlutterFlow project to a local folder. Requires flutterflow_cli installed.",
    {
      projectId: z.string().describe("The FlutterFlow project ID"),
      dest: z.string().optional().describe("Destination folder (defaults to ~/flutterflow-exports/)"),
      branchName: z.string().default("main").describe("Branch to download (default: main)"),
      includeAssets: z.boolean().default(false).describe("Include media assets (images, etc.)"),
      asDartFix: z.boolean().default(false).describe("Run dart fix on downloaded code"),
      asModule: z.boolean().default(false).describe("Generate as a Flutter module"),
      asDebug: z.boolean().default(false).describe("Enable debug logging for FlutterFlow Debug Panel"),
      projectEnvironment: z.string().optional().describe("Specify project environment"),
    },
    async ({ projectId, dest, branchName, includeAssets, asDartFix, asModule, asDebug, projectEnvironment }) => {
      const outputDir = dest || join(DEFAULT_EXPORT_DIR, projectId);

      const args = [
        "export-code",
        "--project", projectId,
        "--dest", outputDir,
        "--branch-name", branchName,
      ];

      if (includeAssets) args.push("--include-assets");
      else args.push("--no-include-assets");

      if (asDartFix) args.push("--fix");
      else args.push("--no-fix");

      if (asModule) args.push("--as-module");
      else args.push("--no-as-module");

      if (asDebug) args.push("--as-debug");
      else args.push("--no-as-debug");

      if (projectEnvironment) args.push("--project-environment", projectEnvironment);

      args.push("--no-parent-folder");

      const { stdout, stderr } = await runFlutterFlowCli(args);

      return {
        content: [
          {
            type: "text",
            text: `## Code Exported Successfully\n\n**Destination:** ${outputDir}\n\n**Branch:** ${branchName}\n\n${stdout}\n${stderr ? `\n**Warnings:**\n${stderr}` : ""}`,
          },
        ],
      };
    }
  );

  // Deploy Firebase
  server.tool(
    "deploy_firebase",
    "Deploy Firebase configuration (Firestore rules, indexes, etc.) for a FlutterFlow project. Requires flutterflow_cli, npm, and firebase-tools.",
    {
      projectId: z.string().describe("The FlutterFlow project ID"),
      appendRules: z.boolean().default(false).describe("Append to existing Firestore rules instead of overwriting"),
    },
    async ({ projectId, appendRules }) => {
      const args = [
        "deploy-firebase",
        "--project", projectId,
      ];

      if (appendRules) args.push("--append-rules");

      const { stdout, stderr } = await runFlutterFlowCli(args);

      return {
        content: [
          {
            type: "text",
            text: `## Firebase Deployed\n\n${stdout}\n${stderr ? `\n**Warnings:**\n${stderr}` : ""}`,
          },
        ],
      };
    }
  );
}
