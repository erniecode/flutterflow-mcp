/**
 * Local file-based cache for FlutterFlow project YAMLs.
 * Stores files under .ff-cache/<projectId>/ so API calls are minimized.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, unlinkSync, rmSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const CACHE_ROOT = join(homedir(), ".claude", "mcp-servers", "flutterflow-mcp", ".ff-cache");

interface CacheMeta {
  syncedAt: string;
  fileCount: number;
}

function cacheDir(projectId: string): string {
  const dir = join(CACHE_ROOT, projectId);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function sanitizeKey(fileKey: string): string {
  return fileKey.replace(/[/\\:*?"<>|]/g, "_");
}

export function cacheWrite(projectId: string, fileKey: string, content: string): void {
  const filePath = join(cacheDir(projectId), `${sanitizeKey(fileKey)}.yaml`);
  writeFileSync(filePath, content, "utf-8");
}

export function cacheWriteBulk(projectId: string, files: Record<string, string>): void {
  const dir = cacheDir(projectId);
  for (const [key, content] of Object.entries(files)) {
    const filePath = join(dir, `${sanitizeKey(key)}.yaml`);
    writeFileSync(filePath, content, "utf-8");
  }
  // Write metadata
  const meta: CacheMeta = {
    syncedAt: new Date().toISOString(),
    fileCount: Object.keys(files).length,
  };
  writeFileSync(join(dir, "_meta.json"), JSON.stringify(meta, null, 2), "utf-8");
}

export function cacheRead(projectId: string, fileKey: string): string | null {
  const filePath = join(cacheDir(projectId), `${sanitizeKey(fileKey)}.yaml`);
  if (!existsSync(filePath)) return null;
  return readFileSync(filePath, "utf-8");
}

export function cacheListKeys(projectId: string, prefix?: string): string[] {
  const dir = cacheDir(projectId);
  if (!existsSync(dir)) return [];

  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".yaml"))
    .map((f) => f.replace(/\.yaml$/, ""));

  if (prefix) {
    const sanitizedPrefix = sanitizeKey(prefix);
    return files.filter((f) => f.startsWith(sanitizedPrefix));
  }
  return files;
}

export function cacheMeta(projectId: string): CacheMeta | null {
  const metaPath = join(cacheDir(projectId), "_meta.json");
  if (!existsSync(metaPath)) return null;
  return JSON.parse(readFileSync(metaPath, "utf-8"));
}

export function cacheInvalidate(projectId: string, fileKey: string): void {
  const filePath = join(cacheDir(projectId), `${sanitizeKey(fileKey)}.yaml`);
  if (existsSync(filePath)) unlinkSync(filePath);
}

export function cacheClear(projectId: string): void {
  const dir = join(CACHE_ROOT, projectId);
  if (existsSync(dir)) {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function isCached(projectId: string): boolean {
  return cacheMeta(projectId) !== null;
}
