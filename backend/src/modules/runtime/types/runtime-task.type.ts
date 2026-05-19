import { RuntimePlan } from "./runtime-plan.type";
import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";
import { RuntimeValidationResult } from "./validation-result.type";
import { RuntimeTaskStatus } from "../state-machine/runtime-task-status.enum";
import { RuntimeWorkspaceStatus } from "../state-machine/runtime-workspace-status.enum";

export interface RuntimeTask {
  id: number;
  blueprintId: number;
  workspaceName: string;
  status: RuntimeTaskStatus;
  plan: RuntimePlan;
  validation: RuntimeValidationResult;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  errorMessage: string | null;
  progress: RuntimeTaskProgress;
  progressMessage: string | null;
  workspaceStatus: RuntimeWorkspaceStatus;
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