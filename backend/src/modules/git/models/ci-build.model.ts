export type GitCiPipelineStatus =
  | "created"
  | "waiting_for_resource"
  | "preparing"
  | "pending"
  | "running"
  | "success"
  | "failed"
  | "canceled"
  | "skipped"
  | "manual"
  | "scheduled";

export type CiBuildTaskStatus = "pending" | "running" | "success" | "failed" | "partial";

export interface GitCiBuildProjectView {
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

export interface GitCiBuildTaskView {
  id: number;
  gitInstanceId: number;
  productName: string;
  taskName: string;
  version: string;
  description: string;
  status: CiBuildTaskStatus;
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
  projects: GitCiBuildProjectView[];
}

export interface GitPipeline {
  id: number;
  status: GitCiPipelineStatus | string;
  ref: string;
  webUrl?: string;
  createdAt?: string;
  updatedAt?: string;
  finishedAt?: string | null;
}
