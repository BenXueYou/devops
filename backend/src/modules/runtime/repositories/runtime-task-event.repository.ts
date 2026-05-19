import { RuntimeTaskEvent, RuntimeTaskEventType } from "../types/runtime-task-event.type";
import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";

export const RUNTIME_TASK_EVENT_REPOSITORY = Symbol("RUNTIME_TASK_EVENT_REPOSITORY");

export interface RuntimeTaskEventRepository {
  create(input: {
    taskId: number;
    eventType: RuntimeTaskEventType;
    progress?: RuntimeTaskProgress;
    message: string;
    payloadJson?: Record<string, unknown>;
  }): Promise<RuntimeTaskEvent>;
  findByTaskId(taskId: number): Promise<RuntimeTaskEvent[]>;
}