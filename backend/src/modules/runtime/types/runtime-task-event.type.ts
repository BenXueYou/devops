import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";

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
  | "WORKSPACE_PUSH_COMPLETED"
  | "WORKSPACE_PACKAGE_CREATED"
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