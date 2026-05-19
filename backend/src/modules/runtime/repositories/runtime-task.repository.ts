import { RuntimePlan } from "../types/runtime-plan.type";
import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";
import { RuntimeTask, RuntimeTaskSummary } from "../types/runtime-task.type";
import { RuntimeValidationResult } from "../types/validation-result.type";
import { RuntimeTaskStatus } from "../state-machine/runtime-task-status.enum";
import { RuntimeWorkspaceStatus } from "../state-machine/runtime-workspace-status.enum";

export const RUNTIME_TASK_REPOSITORY = Symbol("RUNTIME_TASK_REPOSITORY");

export interface RuntimeTaskRepository {
  create(input: {
    blueprintId: number;
    workspaceName: string;
    status: RuntimeTaskStatus;
    plan: RuntimePlan;
    validation: RuntimeValidationResult;
    errorMessage?: string | null;
    progress?: RuntimeTaskProgress;
    progressMessage?: string | null;
    workspaceStatus?: RuntimeWorkspaceStatus;
  }): Promise<RuntimeTask>;
  findAll(): Promise<RuntimeTaskSummary[]>;
  findById(id: number): Promise<RuntimeTask | null>;
  updateStatus(
    id: number,
    status: RuntimeTaskStatus,
    errorMessage?: string | null,
    progress?: RuntimeTaskProgress,
    progressMessage?: string | null,
  ): Promise<RuntimeTask | null>;
  updateProgress(id: number, progress: RuntimeTaskProgress, progressMessage?: string | null): Promise<RuntimeTask | null>;
  updatePlan(id: number, plan: RuntimePlan): Promise<RuntimeTask | null>;
  updateWorkspaceStatus(id: number, workspaceStatus: RuntimeWorkspaceStatus): Promise<RuntimeTask | null>;
  deleteById(id: number): Promise<boolean>;
}