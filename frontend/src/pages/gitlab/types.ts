export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

export interface GitlabInstance {
  id: number;
  name: string;
  url: string;
  createdAt: string;
  updatedAt: string;
}

export interface GitlabProject {
  id: number;
  name: string;
  pathWithNamespace: string;
  defaultBranch: string;
  webUrl: string;
  lastActivityAt?: string;
}

export interface GitlabBranch {
  name: string;
  merged: boolean;
  protected: boolean;
  default: boolean;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
