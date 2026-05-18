export interface GitProject {
  id: number;
  name: string;
  pathWithNamespace: string;
  defaultBranch: string;
  webUrl: string;
  lastActivityAt?: string;
}

export interface GitBranch {
  name: string;
  merged: boolean;
  protected: boolean;
  default: boolean;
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

  testConnection(): Promise<{ ok: boolean; message: string }>;
}
