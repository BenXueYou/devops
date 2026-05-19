export interface DashboardSummary {
  workspaceCount: number;
  blueprintCount: number;
  runtimeTaskCount: number;
  gitlabInstanceCount: number;
  failedTaskCount: number;
}

export interface WorkspaceRow {
  id: string;
  taskId: string;
  workspaceName: string;
  rootDir: string;
  currentBranch?: string;
  lastUsedAt: string;
  status: "running" | "idle" | "archived";
  isArchived?: boolean;
  favorite?: boolean;
}

export interface BlueprintFavorite {
  id: string;
  name: string;
  projectCount: number;
  lastUsedAt: string;
}
