export type RuntimeStatus = "pending" | "running" | "failed" | "success";

export interface RuntimeTask {
  taskId: string;
  workspaceName: string;
  status: RuntimeStatus;
  progress: number;
  createdAt: string;
  logs: string[];
}

export interface RuntimeTimelineEvent {
  id: string;
  title: string;
  timestamp: string;
  type: "primary" | "success" | "warning" | "danger" | "info";
}
