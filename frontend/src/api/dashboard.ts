import http, { unwrapApiData } from "@/api/http";
import type { DashboardSummary, WorkspaceRow, BlueprintFavorite } from "@/types/dashboard";
import type { RuntimeTask } from "@/types/runtime";
import type { GitlabHealth } from "@/types/gitlab";

interface RuntimeWorkspaceApiRow {
  id: number;
  taskId: number;
  workspaceName: string;
  rootDir: string;
  lastUsedAt: string | null;
  status: "created" | "active" | "archived" | "cleaned";
  isArchived?: boolean;
  favorite?: boolean;
}

interface RuntimeTaskApiRow {
  id: number;
  workspaceName: string;
  status: "pending" | "validated" | "queued" | "running" | "success" | "failed" | "cancelled";
  progress: string;
  createdAt: string;
}

interface BlueprintApiRow {
  id: number;
  name: string;
  updatedAt: string;
  projects: Array<unknown>;
}

interface GitlabInstanceApiRow {
  id: number;
  name: string;
  url: string;
  status?: string;
  tokenStatus?: string;
}

function mapWorkspaceStatus(status: RuntimeWorkspaceApiRow["status"]): WorkspaceRow["status"] {
  if (status === "active") return "running";
  if (status === "created") return "idle";
  return "archived";
}

function mapTaskStatus(status: RuntimeTaskApiRow["status"]): RuntimeTask["status"] {
  if (status === "success") return "success";
  if (status === "failed" || status === "cancelled") return "failed";
  if (status === "running") return "running";
  return "pending";
}

function progressToPercent(progress: string): number {
  const map: Record<string, number> = {
    queued: 10,
    preparing: 25,
    cloning: 50,
    checkout: 75,
    completed: 100,
    failed: 100,
  };
  return map[progress] ?? 0;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const [workspaces, blueprints, tasks, instances] = await Promise.all([
    getRecentWorkspaces(),
    getFavoriteBlueprints(),
    getRecentRuntimeTasks(),
    getGitlabHealth(),
  ]);

  return {
    workspaceCount: workspaces.length,
    blueprintCount: blueprints.length,
    runtimeTaskCount: tasks.length,
    gitlabInstanceCount: instances.length,
    failedTaskCount: tasks.filter((task) => task.status === "failed").length,
  };
}

export async function getRecentWorkspaces(): Promise<WorkspaceRow[]> {
  const { data } = await http.get<RuntimeWorkspaceApiRow[] | { code: number; message: string; data: RuntimeWorkspaceApiRow[] }>(
    "/runtime/workspaces",
  );
  const rows = unwrapApiData(data);

  return rows.slice(0, 8).map((item) => ({
    id: String(item.id),
    taskId: String(item.taskId),
    workspaceName: item.workspaceName,
    rootDir: item.rootDir,
    lastUsedAt: item.lastUsedAt || "-",
    status: mapWorkspaceStatus(item.status),
    isArchived: !!item.isArchived,
    favorite: !!item.favorite,
  }));
}

export async function getRecentRuntimeTasks(): Promise<RuntimeTask[]> {
  const { data } = await http.get<RuntimeTaskApiRow[] | { code: number; message: string; data: RuntimeTaskApiRow[] }>(
    "/runtime/tasks",
  );
  const rows = unwrapApiData(data);

  return rows.slice(0, 8).map((item) => ({
    taskId: String(item.id),
    workspaceName: item.workspaceName,
    status: mapTaskStatus(item.status),
    progress: progressToPercent(item.progress),
    createdAt: item.createdAt,
    logs: [],
  }));
}

export async function getFavoriteBlueprints(): Promise<BlueprintFavorite[]> {
  const { data } = await http.get<BlueprintApiRow[] | { code: number; message: string; data: BlueprintApiRow[] }>(
    "/workspace/blueprints",
  );
  const rows = unwrapApiData(data);

  return rows.slice(0, 8).map((item) => ({
    id: String(item.id),
    name: item.name,
    projectCount: item.projects?.length ?? 0,
    lastUsedAt: item.updatedAt,
  }));
}

export async function getGitlabHealth(): Promise<GitlabHealth[]> {
  const { data } = await http.get<GitlabInstanceApiRow[] | { code: number; message: string; data: GitlabInstanceApiRow[] }>(
    "/gitlab/instances",
  );
  const rows = unwrapApiData(data);

  return rows.map((item) => ({
    id: String(item.id),
    gitlabName: item.name,
    url: item.url,
    status: item.status === "offline" ? "offline" : "online",
    tokenStatus: item.tokenStatus === "expired" ? "expired" : "valid",
  }));
}
