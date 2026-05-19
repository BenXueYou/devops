import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";

export interface RuntimeTaskLog {
  id: number;
  taskId: number;
  level: "INFO" | "WARN" | "ERROR";
  progress: RuntimeTaskProgress | null;
  message: string;
  createdAt: string;
}