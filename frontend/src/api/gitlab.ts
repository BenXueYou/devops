import http, { unwrapApiData } from "@/api/http";
import type { GitlabHealth, GitlabProject } from "@/types/gitlab";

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
}

export async function getGitlabInstances(): Promise<GitlabHealth[]> {
  const { data } = await http.get<GitlabInstanceApi[] | { code: number; message: string; data: GitlabInstanceApi[] }>(
    "/gitlab/instances",
  );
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

  const { data } = await http.get<
    PagedResult<GitlabProjectApi> | { code: number; message: string; data: PagedResult<GitlabProjectApi> }
  >("/gitlab/projects", {
    params: {
      instanceId: Number(first.id),
      page: 1,
      pageSize: 200,
    },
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

export async function getGitlabProjectBranches(projectId: number): Promise<string[]> {
  const instances = await getGitlabInstances();
  const first = instances[0];
  if (!first) {
    return [];
  }

  const { data } = await http.get<
    PagedResult<GitlabBranchApi> | { code: number; message: string; data: PagedResult<GitlabBranchApi> }
  >("/gitlab/branches", {
    params: {
      instanceId: Number(first.id),
      projectId,
      page: 1,
      pageSize: 100,
    },
  });

  return unwrapApiData(data).items.map((item) => item.name);
}

export async function getGitlabProjectTags(projectId: number): Promise<string[]> {
  const instances = await getGitlabInstances();
  const first = instances[0];
  if (!first) {
    return [];
  }

  const { data } = await http.get<
    PagedResult<GitlabTagApi> | { code: number; message: string; data: PagedResult<GitlabTagApi> }
  >("/gitlab/tags", {
    params: {
      instanceId: Number(first.id),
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

  const { data } = await http.get<
    PagedResult<GitlabNamespaceApi> | { code: number; message: string; data: PagedResult<GitlabNamespaceApi> }
  >("/gitlab/namespaces", {
    params: {
      instanceId: Number(first.id),
      page: 1,
      pageSize: 100,
    },
  });

  return unwrapApiData(data).items.map((item) => ({
    id: item.id,
    name: item.name,
    fullPath: item.fullPath,
  }));
}
