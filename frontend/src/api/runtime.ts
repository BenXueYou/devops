import http, { unwrapApiData } from "@/api/http";
import type { RuntimeTask, RuntimeTimelineEvent } from "@/types/runtime";

export interface RuntimeWorkspacePushResult {
  workspaceId: number;
  projectId: number;
  projectWebUrl?: string;
  remoteUrl: string;
  branch: string;
}

export interface RuntimePlanAction {
  type: "clone";
  projectId: number;
  projectName: string;
  branch: string;
  targetDir: string;
}

export interface RuntimePlan {
  workspaceName: string;
  workspaceSlug: string;
  rootDir: string;
  actions: RuntimePlanAction[];
}

export interface RuntimeValidationIssue {
  level: "ERROR" | "WARNING" | "INFO";
  code: string;
  message: string;
  meta?: Record<string, unknown>;
}

export interface RuntimeValidationResult {
  valid: boolean;
  errors: RuntimeValidationIssue[];
  warnings: RuntimeValidationIssue[];
  infos: RuntimeValidationIssue[];
}

interface RuntimeTaskApi {
  id: number;
  workspaceName: string;
  status: "pending" | "validated" | "queued" | "running" | "success" | "failed" | "cancelled";
  progress: string;
  createdAt: string;
}

interface RuntimeTaskEventApi {
  id: number;
  eventType: string;
  message: string;
  createdAt: string;
}

interface RuntimeTaskLogApi {
  id: number;
  message: string;
}

function mapTaskStatus(status: RuntimeTaskApi["status"]): RuntimeTask["status"] {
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

function toTask(item: RuntimeTaskApi): RuntimeTask {
  return {
    taskId: String(item.id),
    workspaceName: item.workspaceName,
    status: mapTaskStatus(item.status),
    progress: progressToPercent(item.progress),
    createdAt: item.createdAt,
    logs: [],
  };
}

export async function getRuntimeTasks(): Promise<RuntimeTask[]> {
  const { data } = await http.get<RuntimeTaskApi[] | { code: number; message: string; data: RuntimeTaskApi[] }>(
    "/runtime/tasks",
  );
  return unwrapApiData(data).map(toTask);
}

export async function getRuntimeTaskDetail(id: string): Promise<RuntimeTask> {
  const { data } = await http.get<RuntimeTaskApi | { code: number; message: string; data: RuntimeTaskApi }>(
    `/runtime/tasks/${id}`,
  );
  return toTask(unwrapApiData(data));
}

export async function getRuntimeTaskTimeline(id: string): Promise<RuntimeTimelineEvent[]> {
  const { data } = await http.get<RuntimeTaskEventApi[] | { code: number; message: string; data: RuntimeTaskEventApi[] }>(
    `/runtime/tasks/${id}/events`,
  );
  return unwrapApiData(data).map((item) => ({
    id: String(item.id),
    title: item.eventType,
    timestamp: item.createdAt,
    type: item.eventType.includes("FAILED") ? "danger" : item.eventType.includes("COMPLETED") ? "success" : "info",
  }));
}

export async function getRuntimeTaskLogs(id: string): Promise<string[]> {
  const { data } = await http.get<RuntimeTaskLogApi[] | { code: number; message: string; data: RuntimeTaskLogApi[] }>(
    `/runtime/tasks/${id}/logs`,
  );
  return unwrapApiData(data).map((item) => item.message);
}

export async function generateRuntimePlan(payload: { templateId: string }): Promise<RuntimePlan> {
  const blueprintId = Number(payload.templateId);
  if (Number.isNaN(blueprintId) || blueprintId <= 0) {
    throw new Error("无效的模板 ID，无法生成 Runtime Plan");
  }

  const { data } = await http.post<RuntimePlan | { code: number; message: string; data: RuntimePlan }>("/runtime/plan", {
    blueprintId,
  });

  return unwrapApiData(data);
}

export async function validateRuntimePlan(payload: { templateId: string }): Promise<RuntimeValidationResult> {
  const blueprintId = Number(payload.templateId);
  if (Number.isNaN(blueprintId) || blueprintId <= 0) {
    throw new Error("无效的模板 ID，无法校验 Runtime Plan");
  }

  const { data } = await http.post<
    RuntimeValidationResult | { code: number; message: string; data: RuntimeValidationResult }
  >("/runtime/validate", {
    blueprintId,
  });

  return unwrapApiData(data);
}

export async function executeRuntime(payload: { templateId: string }): Promise<{ taskId: string }> {
  const blueprintId = Number(payload.templateId);
  if (Number.isNaN(blueprintId) || blueprintId <= 0) {
    throw new Error("无效的模板 ID，无法创建 Runtime 任务");
  }

  const createResp = await http.post<{ taskId: number } | { code: number; message: string; data: { taskId: number } }>(
    "/runtime/tasks",
    { blueprintId },
  );
  const created = unwrapApiData(createResp.data);
  await http.post(`/runtime/tasks/${created.taskId}/execute`);

  return { taskId: String(created.taskId) };
}

export async function retryRuntimeTask(id: string): Promise<void> {
  await http.post(`/runtime/tasks/${id}/execute`);
}

export async function cleanupRuntimeTask(id: string): Promise<void> {
  await http.post(`/runtime/tasks/${id}/cleanup`);
}

export async function deleteRuntimeTask(id: string): Promise<void> {
  await http.delete(`/runtime/tasks/${id}`);
}

export async function favoriteRuntimeWorkspace(id: string, favorite: boolean): Promise<void> {
  await http.post(`/runtime/workspaces/${id}/favorite`, { favorite });
}

export async function syncRuntimeWorkspace(id: string): Promise<void> {
  await http.post(`/runtime/workspaces/${id}/sync`);
}

export async function openRuntimeWorkspace(id: string): Promise<void> {
  await http.post(`/runtime/workspaces/${id}/open`);
}

export async function openRuntimeWorkspaceTerminal(id: string): Promise<void> {
  await http.post(`/runtime/workspaces/${id}/open-terminal`);
}

export async function archiveRuntimeWorkspace(id: string): Promise<void> {
  await http.post(`/runtime/workspaces/${id}/archive`);
}

export async function cleanupRuntimeWorkspaceTask(taskId: string): Promise<void> {
  await cleanupRuntimeTask(taskId);
}

export async function pushRuntimeWorkspace(
  id: string,
  payload?: { projectName?: string; projectPath?: string; branch?: string; namespaceId?: number },
): Promise<RuntimeWorkspacePushResult> {
  const { data } = await http.post<
    RuntimeWorkspacePushResult | { code: number; message: string; data: RuntimeWorkspacePushResult }
  >(`/runtime/workspaces/${id}/push`, payload || {});
  return unwrapApiData(data);
}

export async function downloadRuntimeWorkspacePackage(id: string): Promise<Blob> {
  const { data } = await http.get(`/runtime/workspaces/${id}/download`, {
    responseType: "blob",
  });
  return data as Blob;
}
