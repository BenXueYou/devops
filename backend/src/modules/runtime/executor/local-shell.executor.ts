import { Inject, Injectable } from "@nestjs/common";
import { RUNTIME_TASK_LOG_REPOSITORY, RuntimeTaskLogRepository } from "../repositories/runtime-task-log.repository";
import { RUNTIME_TASK_EVENT_REPOSITORY, RuntimeTaskEventRepository } from "../repositories/runtime-task-event.repository";
import { RUNTIME_TASK_REPOSITORY, RuntimeTaskRepository } from "../repositories/runtime-task.repository";
import { RuntimeWorkspaceService } from "../environment/runtime-workspace.service";
import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";
import { RuntimeTaskTransitionService } from "../state-machine/runtime-task-transition.service";
import { RuntimeExecutor } from "./runtime-executor.interface";
import { RuntimeExecutorContext, RuntimeExecutorResult } from "./executor.types";
import * as path from "path";
import { mkdir } from "fs/promises";
import simpleGit from "simple-git";
import { GitInstanceService } from "../../git/services/git-instance.service";
import { GitProviderFactory } from "../../git/services/git-provider.factory";
import { WorkspaceService } from "../../workspace/workspace.service";
import { CLONE_RETRY_POLICY } from "../retry/retry-policy";
import { RetryExecutor } from "../retry/retry-executor";

@Injectable()
export class LocalShellGitExecutor implements RuntimeExecutor {
  constructor(
    private readonly transitionService: RuntimeTaskTransitionService,
    private readonly workspaceService: WorkspaceService,
    private readonly runtimeWorkspaceService: RuntimeWorkspaceService,
    private readonly retryExecutor: RetryExecutor,
    private readonly gitInstanceService: GitInstanceService,
    private readonly gitProviderFactory: GitProviderFactory,
    @Inject(RUNTIME_TASK_REPOSITORY)
    private readonly taskRepository: RuntimeTaskRepository,
    @Inject(RUNTIME_TASK_EVENT_REPOSITORY)
    private readonly eventRepository: RuntimeTaskEventRepository,
    @Inject(RUNTIME_TASK_LOG_REPOSITORY)
    private readonly logRepository: RuntimeTaskLogRepository,
  ) {}

  async execute(context: RuntimeExecutorContext): Promise<RuntimeExecutorResult> {
    try {
      await this.transitionService.transitionToQueued(context.taskId);
      await this.logRepository.create({
        taskId: context.taskId,
        level: "INFO",
        progress: RuntimeTaskProgress.Queued,
        message: "task queued by runtime executor",
      });

      await this.transitionService.transitionToRunning(context.taskId);

      const task = await this.taskRepository.findById(context.taskId);
      if (!task) {
        throw new Error(`runtime task ${context.taskId} not found`);
      }

      const blueprint = await this.workspaceService.findById(task.blueprintId);
      const gitInstance = await this.gitInstanceService.getById(blueprint.gitInstanceId);
      const provider = this.gitProviderFactory.create(gitInstance);
      const rootDir = path.resolve(task.plan.rootDir);

      this.runtimeWorkspaceService.validateTaskRootPath(context.taskId, rootDir);

      await this.runtimeWorkspaceService.ensureTaskWorkspace(context.taskId);
      await mkdir(rootDir, { recursive: true });
      await this.eventRepository.create({
        taskId: context.taskId,
        eventType: "WORKSPACE_CREATED",
        message: "task workspace prepared",
        payloadJson: { rootDir },
      });
      await this.logRepository.create({
        taskId: context.taskId,
        level: "INFO",
        message: `workspace created: ${rootDir}`,
      });

      await this.transitionService.transitionProgress(
        context.taskId,
        RuntimeTaskProgress.Preparing,
        "preparing runtime workspace",
      );
      await this.logRepository.create({
        taskId: context.taskId,
        level: "INFO",
        progress: RuntimeTaskProgress.Preparing,
        message: "preparing runtime workspace",
      });
      await this.delay(500);

      for (const action of task.plan.actions) {
        const refType = action.refType || "branch";
        const project = await provider.getProjectById(action.projectId);
        const targetDir = path.join(rootDir, action.targetDir);

        await this.transitionService.transitionProgress(
          context.taskId,
          RuntimeTaskProgress.Cloning,
          `cloning ${action.projectName}`,
        );
        await this.logRepository.create({
          taskId: context.taskId,
          level: "INFO",
          progress: RuntimeTaskProgress.Cloning,
          message: `cloning ${action.projectName} -> ${targetDir}`,
        });

        await this.retryExecutor.execute(
          async () => {
            await this.runtimeWorkspaceService.safeRemoveDirectory(context.taskId, targetDir);
            const authUrl = this.buildAuthenticatedCloneUrl(project.httpCloneUrl, gitInstance.token);
            await simpleGit().clone(authUrl, targetDir, ["--branch", action.branch, "--single-branch"]);
          },
          CLONE_RETRY_POLICY,
          {
            onRetry: async ({ retryCount, maxRetry, error }) => {
              const reason = error instanceof Error ? error.message : "unknown error";
              const message = `clone failed, retrying ${retryCount}/${maxRetry}`;
              await this.eventRepository.create({
                taskId: context.taskId,
                eventType: "CLONE_RETRYING",
                progress: RuntimeTaskProgress.Cloning,
                message,
                payloadJson: {
                  projectId: action.projectId,
                  projectName: action.projectName,
                  refType,
                  branch: action.branch,
                  retryCount,
                  maxRetry,
                  reason,
                },
              });
              await this.logRepository.create({
                taskId: context.taskId,
                level: "WARN",
                progress: RuntimeTaskProgress.Cloning,
                message,
              });
            },
            onSuccessAfterRetry: async (retryCount) => {
              const message = "clone retry success";
              await this.eventRepository.create({
                taskId: context.taskId,
                eventType: "CLONE_RETRY_SUCCESS",
                progress: RuntimeTaskProgress.Cloning,
                message,
                payloadJson: {
                  projectId: action.projectId,
                  projectName: action.projectName,
                  refType,
                  branch: action.branch,
                  retryCount,
                },
              });
              await this.logRepository.create({
                taskId: context.taskId,
                level: "INFO",
                progress: RuntimeTaskProgress.Cloning,
                message,
              });
            },
          },
        );

        await this.transitionService.transitionProgress(
          context.taskId,
          RuntimeTaskProgress.Checkout,
          `checking out ${refType} ${action.branch} for ${action.projectName}`,
        );
        await this.logRepository.create({
          taskId: context.taskId,
          level: "INFO",
          progress: RuntimeTaskProgress.Checkout,
          message: `checked out ${refType} ${action.branch} for ${action.projectName}`,
        });
      }

      await this.transitionService.transitionToSuccess(context.taskId);
      await this.logRepository.create({
        taskId: context.taskId,
        level: "INFO",
        progress: RuntimeTaskProgress.Completed,
        message: "runtime executor completed",
      });

      return {
        taskId: context.taskId,
        status: "success",
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "runtime executor failed";

      if (message.includes("unsafe delete blocked")) {
        await this.eventRepository.create({
          taskId: context.taskId,
          eventType: "SAFE_DELETE_BLOCKED",
          message,
          payloadJson: {},
        });
      }

      await this.transitionService.transitionToFailed(context.taskId, message);
      await this.logRepository.create({
        taskId: context.taskId,
        level: "ERROR",
        progress: RuntimeTaskProgress.Failed,
        message,
      });

      return {
        taskId: context.taskId,
        status: "failed",
      };
    }
  }

  private buildAuthenticatedCloneUrl(cloneUrl: string, token: string): string {
    const url = new URL(cloneUrl);
    url.username = "oauth2";
    url.password = token;
    return url.toString();
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
