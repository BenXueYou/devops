export interface GitProject {
  id: number;
  name: string;
  pathWithNamespace: string;
  defaultBranch: string;
  webUrl: string;
  lastActivityAt?: string;
}

export interface GitProjectDetail {
  id: number;
  name: string;
  defaultBranch: string;
  httpCloneUrl: string;
  webUrl?: string;
}

export interface GitBranch {
  name: string;
  merged: boolean;
  protected: boolean;
  default: boolean;
}

export interface GitTag {
  name: string;
}

export interface GitNamespace {
  id: number;
  name: string;
  fullPath: string;
}

export interface GitProjectsResult {
  items: GitProject[];
  page: number;
  pageSize: number;
  total: number;
}

export interface GitBranchesResult {
  items: GitBranch[];
  page: number;
  pageSize: number;
  total: number;
}

export interface GitTagsResult {
  items: GitTag[];
  page: number;
  pageSize: number;
  total: number;
}

export interface GitNamespacesResult {
  items: GitNamespace[];
  page: number;
  pageSize: number;
  total: number;
}

export interface GitProvider {
  getProjects(input: {
    keyword?: string;
    page: number;
    pageSize: number;
  }): Promise<GitProjectsResult>;

  getBranches(input: {
    projectId: number;
    keyword?: string;
    page: number;
    pageSize: number;
  }): Promise<GitBranchesResult>;

  getTags(input: {
    projectId: number;
    keyword?: string;
    page: number;
    pageSize: number;
  }): Promise<GitTagsResult>;

  getNamespaces(input: {
    keyword?: string;
    page: number;
    pageSize: number;
  }): Promise<GitNamespacesResult>;

  getProjectById(projectId: number): Promise<GitProjectDetail>;

  ensureProject(input: {
    name: string;
    path?: string;
    visibility?: "private" | "internal" | "public";
    namespaceId?: number;
  }): Promise<GitProjectDetail>;

  testConnection(): Promise<{ ok: boolean; message: string }>;
}
