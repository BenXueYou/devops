import { RuntimeTaskLog } from "../types/runtime-task-log.type";
import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";

export const RUNTIME_TASK_LOG_REPOSITORY = Symbol("RUNTIME_TASK_LOG_REPOSITORY");

export interface RuntimeTaskLogRepository {
  create(input: {
    taskId: number;
    level: "INFO" | "WARN" | "ERROR";
    progress?: RuntimeTaskProgress;
    message: string;
  }): Promise<RuntimeTaskLog>;
  findByTaskId(taskId: number): Promise<RuntimeTaskLog[]>;
}