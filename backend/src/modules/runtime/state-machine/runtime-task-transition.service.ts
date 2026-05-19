import { Inject, Injectable } from "@nestjs/common";
import { RUNTIME_TASK_EVENT_REPOSITORY, RuntimeTaskEventRepository } from "../repositories/runtime-task-event.repository";
import { RUNTIME_TASK_REPOSITORY, RuntimeTaskRepository } from "../repositories/runtime-task.repository";
import { RuntimeTaskProgress } from "./runtime-task-progress.enum";
import { RuntimeTaskStatus } from "./runtime-task-status.enum";
import { RuntimeTaskStateMachine } from "./runtime-task-state-machine";

@Injectable()
export class RuntimeTaskTransitionService {
  constructor(
    private readonly stateMachine: RuntimeTaskStateMachine,
    @Inject(RUNTIME_TASK_REPOSITORY)
    private readonly taskRepository: RuntimeTaskRepository,
    @Inject(RUNTIME_TASK_EVENT_REPOSITORY)
    private readonly eventRepository: RuntimeTaskEventRepository,
  ) {}

  async transitionToValidated(taskId: number) {
    return this.transition(
      taskId,
      RuntimeTaskStatus.Validated,
      "VALIDATION_PASSED",
      "task validation passed",
      null,
      RuntimeTaskProgress.Queued,
      "task validated and ready to queue",
    );
  }

  async transitionToQueued(taskId: number) {
    return this.transition(
      taskId,
      RuntimeTaskStatus.Queued,
      "TASK_QUEUED",
      "task queued for execution",
      null,
      RuntimeTaskProgress.Queued,
      "task queued for execution",
    );
  }

  async transitionToRunning(taskId: number) {
    return this.transition(
      taskId,
      RuntimeTaskStatus.Running,
      "TASK_STARTED",
      "task execution started",
      null,
      RuntimeTaskProgress.Preparing,
      "runtime execution started",
    );
  }

  async transitionToFailed(taskId: number, message = "task failed") {
    return this.transition(
      taskId,
      RuntimeTaskStatus.Failed,
      "TASK_FAILED",
      message,
      message,
      RuntimeTaskProgress.Failed,
      message,
    );
  }

  async transitionToSuccess(taskId: number) {
    return this.transition(
      taskId,
      RuntimeTaskStatus.Success,
      "TASK_COMPLETED",
      "task execution completed",
      null,
      RuntimeTaskProgress.Completed,
      "task execution completed",
    );
  }

  async cancelTask(taskId: number) {
    return this.transition(
      taskId,
      RuntimeTaskStatus.Cancelled,
      "TASK_CANCELLED",
      "task cancelled",
      null,
      RuntimeTaskProgress.Failed,
      "task cancelled",
    );
  }

  async transitionProgress(taskId: number, progress: RuntimeTaskProgress, progressMessage: string) {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      return null;
    }

    const updated = await this.taskRepository.updateProgress(taskId, progress, progressMessage);
    if (!updated) {
      return null;
    }

    await this.eventRepository.create({
      taskId,
      eventType: "TASK_PROGRESS",
      progress,
      message: progressMessage,
      payloadJson: { progress, message: progressMessage },
    });

    return updated;
  }

  async retryTask(taskId: number) {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      return null;
    }

    this.stateMachine.assertTransition(task.status, RuntimeTaskStatus.Queued);
    const updated = await this.taskRepository.updateStatus(
      taskId,
      RuntimeTaskStatus.Queued,
      null,
      RuntimeTaskProgress.Queued,
      "task retried and moved to queued",
    );
    if (!updated) {
      return null;
    }

    await this.eventRepository.create({
      taskId,
      eventType: "TASK_RETRYING",
      progress: RuntimeTaskProgress.Queued,
      message: "task retried and moved to queued",
      payloadJson: { from: task.status, to: RuntimeTaskStatus.Queued },
    });

    return updated;
  }

  private async transition(
    taskId: number,
    to: RuntimeTaskStatus,
    eventType:
      | "TASK_PROGRESS"
      | "VALIDATION_PASSED"
      | "TASK_QUEUED"
      | "TASK_STARTED"
      | "TASK_FAILED"
      | "TASK_COMPLETED"
      | "TASK_CANCELLED",
    eventMessage: string,
    errorMessage: string | null = null,
    progress?: RuntimeTaskProgress,
    progressMessage?: string,
  ) {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      return null;
    }

    this.stateMachine.assertTransition(task.status, to);
    const updated = await this.taskRepository.updateStatus(taskId, to, errorMessage, progress, progressMessage);
    if (!updated) {
      return null;
    }

    await this.eventRepository.create({
      taskId,
      eventType,
      progress,
      message: eventMessage,
      payloadJson: {
        from: task.status,
        to,
        progress: progress ?? null,
        progressMessage: progressMessage ?? null,
      },
    });

    return updated;
  }
}