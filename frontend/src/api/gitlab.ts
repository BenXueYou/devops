import http, { unwrapApiData } from "@/api/http";
import type { GitlabHealth, GitlabProject } from "@/types/gitlab";

export const GITLAB_ACTIVE_INSTANCE_STORAGE_KEY = "gitlab.activeInstanceId";

interface GitlabInstanceApi {
  id: number;
  name: string;
  url: string;
  status?: string;
  tokenStatus?: string;
}

interface GitlabProjectApi {
  id: number;
  name: string;
  pathWithNamespace?: string;
  defaultBranch: string;
  webUrl?: string;
  visibility: "private" | "internal" | "public";
  updatedAt?: string;
  lastActivityAt?: string;
}

interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

interface GitlabBranchApi {
  name: string;
}

interface GitlabTagApi {
  name: string;
}

interface GitlabNamespaceApi {
  id: number;
  name: string;
  fullPath: string;
  parentId?: number | null;
}

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

interface GitlabInstancePayload {
  name: string;
  url: string;
  token: string;
}

interface GitlabProjectQuery {
  instanceId: number;
  keyword?: string;
  namespaceId?: number;
  page?: number;
  pageSize?: number;
}

interface GitlabBranchQuery {
  instanceId: number;
  projectId: number;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

interface GitlabNamespaceQuery {
  instanceId: number;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface CiBuildProjectPayload {
  projectId: number;
  projectName: string;
  pathWithNamespace?: string;
  ref: string;
}

export interface CiBuildProject {
  id: number;
  taskId: number;
  projectId: number;
  projectName: string;
  pathWithNamespace: string;
  ref: string;
  pipelineId: number | null;
  status: string;
  webUrl: string | null;
  errorMessage: string | null;
  triggeredAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CiBuildTask {
  id: number;
  gitInstanceId: number;
  productName: string;
  taskName: string;
  version: string;
  description: string;
  status: "pending" | "running" | "success" | "failed" | "partial";
  triggeredBy: string | null;
  errorMessage: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  projectCount: number;
  successCount: number;
  failedCount: number;
  runningCount: number;
  projects: CiBuildProject[];
}

export function getInstances() {
  return http.get<GitlabInstanceApi[] | ApiEnvelope<GitlabInstanceApi[]>>("/gitlab/instances");
}

export function createInstance(payload: GitlabInstancePayload) {
  return http.post("/gitlab/instances", payload);
}

export function updateInstance(payload: GitlabInstancePayload & { id: number }) {
  return http.put("/gitlab/instances", payload);
}

export function deleteInstance(payload: { id: number }) {
  return http.delete("/gitlab/instances", { data: payload });
}

export function testInstanceConnection(params: { instanceId: number }) {
  return http.get<ApiEnvelope<{ ok: boolean; message: string }>>("/gitlab/instances/test", { params });
}

export function getProjects(params: GitlabProjectQuery) {
  return http.get<PagedResult<GitlabProjectApi> | ApiEnvelope<PagedResult<GitlabProjectApi>>>("/gitlab/projects", {
    params,
  });
}

export function getNamespaces(params: GitlabNamespaceQuery) {
  return http.get<PagedResult<GitlabNamespaceApi> | ApiEnvelope<PagedResult<GitlabNamespaceApi>>>(
    "/gitlab/namespaces",
    { params },
  );
}

export function getBranches(params: GitlabBranchQuery) {
  return http.get<PagedResult<GitlabBranchApi> | ApiEnvelope<PagedResult<GitlabBranchApi>>>("/gitlab/branches", {
    params,
  });
}

export function triggerCiBuild(payload: {
  instanceId: number;
  productName: string;
  taskName?: string;
  version?: string;
  description?: string;
  projects: CiBuildProjectPayload[];
  triggeredBy?: string;
}) {
  return http.post<ApiEnvelope<CiBuildTask>>("/gitlab/ci/tasks", payload);
}

export function getCiBuildTasks(params: { instanceId?: number; page?: number; pageSize?: number }) {
  return http.get<ApiEnvelope<PagedResult<CiBuildTask>>>("/gitlab/ci/tasks", { params });
}

export function getCiBuildTask(id: number) {
  return http.get<ApiEnvelope<CiBuildTask>>(`/gitlab/ci/tasks/${id}`);
}

export function refreshCiBuildTask(id: number) {
  return http.post<ApiEnvelope<CiBuildTask>>(`/gitlab/ci/tasks/${id}/refresh`);
}

export function rebuildCiBuildTask(id: number) {
  return http.post<ApiEnvelope<CiBuildTask>>(`/gitlab/ci/tasks/${id}/rebuild`);
}

export function retryCiBuildProject(taskId: number, projectRowId: number) {
  return http.post<ApiEnvelope<CiBuildTask>>(`/gitlab/ci/tasks/${taskId}/projects/${projectRowId}/retry`);
}

export async function getGitlabInstances(): Promise<GitlabHealth[]> {
  const { data } = await getInstances();
  return unwrapApiData(data).map((item) => ({
    id: String(item.id),
    gitlabName: item.name,
    url: item.url,
    status: item.status === "offline" ? "offline" : "online",
    tokenStatus: item.tokenStatus === "expired" ? "expired" : "valid",
  }));
}

export async function getGitlabProjects(): Promise<GitlabProject[]> {
  const instances = await getGitlabInstances();
  const first = instances[0];
  if (!first) {
    return [];
  }

  const { data } = await getProjects({
    instanceId: Number(first.id),
    page: 1,
    pageSize: 200,
  });

  const rows = unwrapApiData(data).items;
  return rows.map((item) => ({
    id: String(item.id),
    name: item.name,
    pathWithNamespace: item.pathWithNamespace || item.name,
    defaultBranch: item.defaultBranch,
    visibility: item.visibility,
    updatedAt: item.updatedAt || item.lastActivityAt || "-",
  }));
}

export async function getGitlabProjectBranches(projectId: number, instanceId?: number): Promise<string[]> {
  let resolvedInstanceId = instanceId;
  if (!resolvedInstanceId) {
    const instances = await getGitlabInstances();
    const first = instances[0];
    if (!first) {
      return [];
    }
    resolvedInstanceId = Number(first.id);
  }

  const { data } = await getBranches({
    instanceId: resolvedInstanceId,
    projectId,
    page: 1,
    pageSize: 100,
  });

  return unwrapApiData(data).items.map((item) => item.name);
}

export async function getGitlabProjectTags(projectId: number, instanceId?: number): Promise<string[]> {
  let resolvedInstanceId = instanceId;
  if (!resolvedInstanceId) {
    const instances = await getGitlabInstances();
    const first = instances[0];
    if (!first) {
      return [];
    }
    resolvedInstanceId = Number(first.id);
  }

  const { data } = await http.get<
    PagedResult<GitlabTagApi> | { code: number; message: string; data: PagedResult<GitlabTagApi> }
  >("/gitlab/tags", {
    params: {
      instanceId: resolvedInstanceId,
      projectId,
      page: 1,
      pageSize: 100,
    },
  });

  return unwrapApiData(data).items.map((item) => item.name);
}

export async function getGitlabNamespaces(): Promise<Array<{ id: number; name: string; fullPath: string }>> {
  const instances = await getGitlabInstances();
  const first = instances[0];
  if (!first) {
    return [];
  }

  const { data } = await getNamespaces({
    instanceId: Number(first.id),
    page: 1,
    pageSize: 100,
  });

  return unwrapApiData(data).items.map((item) => ({
    id: item.id,
    name: item.name,
    fullPath: item.fullPath,
  }));
}
