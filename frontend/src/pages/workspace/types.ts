export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

export interface GitlabInstance {
  id: number;
  name: string;
  url: string;
}

export interface GitlabProject {
  id: number;
  name: string;
  pathWithNamespace: string;
  defaultBranch: string;
  webUrl: string;
}

export interface WorkspaceBlueprintProject {
  id?: number;
  projectId: number;
  projectName: string;
  branch: string;
  order: number;
}

export interface WorkspaceBlueprint {
  id: number;
  name: string;
  description: string;
  gitInstanceId: number;
  createdAt: string;
  updatedAt: string;
  projects: WorkspaceBlueprintProject[];
}

export interface WorkspaceBlueprintJson {
  workspaceName: string;
  gitInstanceId: number;
  description?: string;
  projects: Array<{
    projectId: number;
    name: string;
    branch: string;
  }>;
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

export type RuntimeTaskStatus =
  | "pending"
  | "validated"
  | "queued"
  | "running"
  | "success"
  | "failed"
  | "cancelled";

export type RuntimeTaskProgress = "queued" | "preparing" | "cloning" | "checkout" | "completed" | "failed";

export type RuntimeWorkspaceStatus = "created" | "active" | "expired" | "cleaned";

export type RuntimeTaskEventType =
  | "TASK_CREATED"
  | "PLAN_GENERATED"
  | "VALIDATION_PASSED"
  | "VALIDATION_FAILED"
  | "ENVIRONMENT_VALIDATED"
  | "ENVIRONMENT_VALIDATION_FAILED"
  | "WORKSPACE_CREATED"
  | "WORKSPACE_CLEANED"
  | "WORKSPACE_REOPENED"
  | "WORKSPACE_OPENED"
  | "TERMINAL_OPENED"
  | "WORKSPACE_SYNC_STARTED"
  | "WORKSPACE_SYNC_COMPLETED"
  | "WORKSPACE_SYNC_FAILED"
  | "SAFE_DELETE_BLOCKED"
  | "CLONE_RETRYING"
  | "CLONE_RETRY_SUCCESS"
  | "TASK_PROGRESS"
  | "TASK_QUEUED"
  | "TASK_STARTED"
  | "TASK_FAILED"
  | "TASK_COMPLETED"
  | "TASK_CANCELLED"
  | "TASK_RETRYING";

export interface RuntimeTaskEvent {
  id: number;
  taskId: number;
  eventType: RuntimeTaskEventType;
  progress: RuntimeTaskProgress | null;
  message: string;
  payloadJson: Record<string, unknown>;
  createdAt: string;
}

export interface RuntimeTaskLog {
  id: number;
  taskId: number;
  level: "INFO" | "WARN" | "ERROR";
  progress: RuntimeTaskProgress | null;
  message: string;
  createdAt: string;
}

export interface RuntimeTaskSummary {
  id: number;
  workspaceName: string;
  status: RuntimeTaskStatus;
  progress: RuntimeTaskProgress;
  progressMessage: string | null;
  workspaceStatus: RuntimeWorkspaceStatus;
  createdAt: string;
}

export interface RuntimeTask {
  id: number;
  blueprintId: number;
  workspaceName: string;
  status: RuntimeTaskStatus;
  progress: RuntimeTaskProgress;
  progressMessage: string | null;
  workspaceStatus: RuntimeWorkspaceStatus;
  plan: RuntimePlan;
  validation: RuntimeValidationResult;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  errorMessage: string | null;
}

export type RuntimeWorkspaceLifecycleStatus = "created" | "active" | "archived" | "cleaned";

export interface RuntimeWorkspace {
  id: number;
  taskId: number;
  workspaceName: string;
  rootDir: string;
  gitInstanceId: number;
  favorite: boolean;
  status: RuntimeWorkspaceLifecycleStatus;
  currentBranch: string | null;
  lastSyncAt: string | null;
  createdAt: string;
  updatedAt: string;
  lastUsedAt: string | null;
}
