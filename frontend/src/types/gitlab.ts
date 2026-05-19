export interface GitlabHealth {
  id: string;
  gitlabName: string;
  url: string;
  status: "online" | "offline";
  tokenStatus: "valid" | "expired";
}

export interface GitlabProject {
  id: string;
  name: string;
  pathWithNamespace: string;
  defaultBranch: string;
  visibility: "private" | "internal" | "public";
  updatedAt: string;
}
