/**
 * FlutterFlow API client
 * Base URL: https://api.flutterflow.io/v2
 * Auth: Bearer token from FLUTTERFLOW_API_TOKEN env var
 */

const BASE_URL = "https://api.flutterflow.io/v2";

export interface FlutterFlowProject {
  projectId: string;
  projectName: string;
  [key: string]: unknown;
}

export interface ValidationResult {
  valid: boolean;
  errors?: string[];
}

function getToken(): string {
  const token = process.env.FLUTTERFLOW_API_TOKEN;
  if (!token) {
    throw new Error("FLUTTERFLOW_API_TOKEN environment variable is not set");
  }
  return token;
}

function headers(): Record<string, string> {
  return {
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json",
  };
}

export async function listProjects(): Promise<FlutterFlowProject[]> {
  const res = await fetch(`${BASE_URL}/l/listProjects`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      project_type: "ALL",
      deserialize_response: true,
    }),
  });

  if (!res.ok) {
    throw new Error(`Failed to list projects: ${res.status} ${res.statusText}`);
  }

  // Response shape: { success: true, value: "<JSON string with { entries: [...] }>" }
  const data = (await res.json()) as { success: boolean; value?: string };
  if (!data.success || !data.value) return [];
  const parsed = JSON.parse(data.value) as { entries?: unknown[] };
  const entries = parsed.entries ?? [];
  return entries
    .filter((e): e is Record<string, unknown> => e != null && typeof e === "object")
    .map((e) => {
      const project = (e.project ?? {}) as Record<string, unknown>;
      return {
        projectId: e.id as string,
        projectName: project.name as string,
        ownerEmail: project.ownerEmail as string,
        updatedAt: (project.Extras as Record<string, unknown>)?.updatedAt as string,
      } as FlutterFlowProject;
    });
}

export async function listPartitionedFileNames(
  projectId: string
): Promise<string[]> {
  const res = await fetch(
    `${BASE_URL}/listPartitionedFileNames?projectId=${encodeURIComponent(projectId)}`,
    { headers: headers() }
  );

  if (!res.ok) {
    throw new Error(`Failed to list files: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as Record<string, unknown>;
  return (data.fileNames ?? data ?? []) as string[];
}

export async function getProjectYamls(
  projectId: string,
  fileNameFilter?: string[]
): Promise<Record<string, string>> {
  const url = new URL(`${BASE_URL}/projectYamls`);
  url.searchParams.set("projectId", projectId);
  if (fileNameFilter?.length) {
    url.searchParams.set("fileNameFilter", JSON.stringify(fileNameFilter));
  }

  const res = await fetch(url.toString(), { headers: headers() });

  if (!res.ok) {
    throw new Error(
      `Failed to get project YAMLs: ${res.status} ${res.statusText}`
    );
  }

  return (await res.json()) as Record<string, string>;
}

export async function validateProjectYaml(
  projectId: string,
  fileKey: string,
  fileContent: string
): Promise<ValidationResult> {
  const res = await fetch(`${BASE_URL}/validateProjectYaml`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ projectId, fileKey, fileContent }),
  });

  if (!res.ok) {
    const body = await res.text();
    return { valid: false, errors: [`${res.status}: ${body}`] };
  }

  const data = (await res.json()) as Record<string, unknown>;
  return { valid: true, ...data };
}

export async function updateProjectByYaml(
  projectId: string,
  fileKeyToContent: Record<string, string>
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${BASE_URL}/updateProjectByYaml`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ projectId, fileKeyToContent }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Failed to update project: ${res.status} - ${body}`);
  }

  return { success: true, message: "Project updated successfully" };
}
