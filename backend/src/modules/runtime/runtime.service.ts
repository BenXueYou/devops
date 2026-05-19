import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { GitInstanceService } from "../git/services/git-instance.service";
import { WorkspaceService } from "../workspace/workspace.service";
import { CreateRuntimeTaskDto } from "./dto/create-runtime-task.dto";
import { GeneratePlanDto } from "./dto/generate-plan.dto";
import { RuntimeEnvironmentService } from "./environment/runtime-environment.service";
import { RuntimeWorkspaceService } from "./environment/runtime-workspace.service";
import { PlanValidator } from "./planner/plan-validator";
import { RUNTIME_TASK_EVENT_REPOSITORY, RuntimeTaskEventRepository } from "./repositories/runtime-task-event.repository";
import { RUNTIME_TASK_LOG_REPOSITORY, RuntimeTaskLogRepository } from "./repositories/runtime-task-log.repository";
import { RUNTIME_TASK_REPOSITORY, RuntimeTaskRepository } from "./repositories/runtime-task.repository";
import { RuntimeExecutorFactory } from "./executor/executor.factory";
import { RuntimeTaskProgress } from "./state-machine/runtime-task-progress.enum";
import { RuntimeTaskTransitionService } from "./state-machine/runtime-task-transition.service";
import { RuntimeTaskStatus } from "./state-machine/runtime-task-status.enum";
import { RuntimeWorkspaceStatus } from "./state-machine/runtime-workspace-status.enum";
import { WorkspacePlanner } from "./planner/workspace-planner";
import { RuntimeValidatorService } from "./validator/runtime-validator.service";
import { RuntimeWorkspaceMetadataService } from "./workspace/runtime-workspace.service";

@Injectable()
export class RuntimeService {
  constructor(
    private readonly workspaceService: WorkspaceService,
    private readonly gitInstanceService: GitInstanceService,
    private readonly workspacePlanner: WorkspacePlanner,
    private readonly runtimeWorkspaceService: RuntimeWorkspaceService,
    private readonly runtimeEnvironmentService: RuntimeEnvironmentService,
    private readonly runtimeWorkspaceMetadataService: RuntimeWorkspaceMetadataService,
    private readonly planValidator: PlanValidator,
    private readonly runtimeValidatorService: RuntimeValidatorService,
    private readonly transitionService: RuntimeTaskTransitionService,
    private readonly executorFactory: RuntimeExecutorFactory,
    @Inject(RUNTIME_TASK_REPOSITORY)
    private readonly taskRepository: RuntimeTaskRepository,
    @Inject(RUNTIME_TASK_EVENT_REPOSITORY)
    private readonly eventRepository: RuntimeTaskEventRepository,
    @Inject(RUNTIME_TASK_LOG_REPOSITORY)
    private readonly logRepository: RuntimeTaskLogRepository,
  ) {}

  async generatePlan(input: GeneratePlanDto) {
    const blueprint = await this.workspaceService.findById(input.blueprintId);
    const plan = this.workspacePlanner.build({
      workspaceName: blueprint.name,
      taskId: 0,
      projects: blueprint.projects,
    });

    return this.planValidator.validate(plan);
  }

  async validatePlan(input: GeneratePlanDto) {
    const blueprint = await this.workspaceService.findById(input.blueprintId);
    const plan = this.workspacePlanner.build({
      workspaceName: blueprint.name,
      taskId: 0,
      projects: blueprint.projects,
    });
    const normalizedPlan = this.planValidator.validate(plan);

    const hasGitInstance = await this.checkGitInstanceExists(blueprint.gitInstanceId);
    return this.runtimeValidatorService.validate({
      plan: normalizedPlan,
      gitInstanceId: blueprint.gitInstanceId,
      hasGitInstance,
      hasProjects: blueprint.projects.length > 0,
    });
  }

  async createTask(input: CreateRuntimeTaskDto) {
    const blueprint = await this.workspaceService.findById(input.blueprintId);
    const initialPlan = this.workspacePlanner.build({
      workspaceName: blueprint.name,
      taskId: 0,
      projects: blueprint.projects,
    });
    const normalizedInitialPlan = this.planValidator.validate(initialPlan);

    const hasGitInstance = await this.checkGitInstanceExists(blueprint.gitInstanceId);
    const validation = await this.runtimeValidatorService.validate({
      plan: normalizedInitialPlan,
      gitInstanceId: blueprint.gitInstanceId,
      hasGitInstance,
      hasProjects: blueprint.projects.length > 0,
    });

    const task = await this.taskRepository.create({
      blueprintId: blueprint.id,
      workspaceName: blueprint.name,
      status: RuntimeTaskStatus.Pending,
      plan: normalizedInitialPlan,
      validation,
      errorMessage: null,
      progress: RuntimeTaskProgress.Queued,
      progressMessage: "task created",
      workspaceStatus: RuntimeWorkspaceStatus.Created,
    });

    const taskPlan = this.planValidator.validate(
      this.workspacePlanner.build({
        workspaceName: blueprint.name,
        taskId: task.id,
        projects: blueprint.projects,
      }),
    );
    await this.runtimeWorkspaceService.validateTaskRootPath(task.id, taskPlan.rootDir);
    await this.taskRepository.updatePlan(task.id, taskPlan);

    await this.eventRepository.create({
      taskId: task.id,
      eventType: "TASK_CREATED",
      progress: RuntimeTaskProgress.Queued,
      message: "runtime task created",
      payloadJson: { blueprintId: blueprint.id },
    });

    await this.eventRepository.create({
      taskId: task.id,
      eventType: "PLAN_GENERATED",
      message: "plan snapshot generated",
      payloadJson: { actions: taskPlan.actions.length, rootDir: taskPlan.rootDir },
    });

    if (validation.valid) {
      await this.transitionService.transitionToValidated(task.id);
    } else {
      await this.eventRepository.create({
        taskId: task.id,
        eventType: "VALIDATION_FAILED",
        message: "validation failed",
        payloadJson: { errors: validation.errors.length },
      });
      await this.transitionService.transitionToFailed(task.id, "validation_failed");
    }

    const latest = await this.taskRepository.findById(task.id);

    return {
      taskId: task.id,
      status: latest?.status || RuntimeTaskStatus.Failed,
    };
  }

  async listTasks() {
    return this.taskRepository.findAll();
  }

  async getTaskById(id: number) {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`Runtime task ${id} not found`);
    }

    return task;
  }

  async getTaskEvents(id: number) {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`Runtime task ${id} not found`);
    }

    return this.eventRepository.findByTaskId(id);
  }

  async getTaskLogs(id: number) {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`Runtime task ${id} not found`);
    }

    return this.logRepository.findByTaskId(id);
  }

  async executeTask(id: number) {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`Runtime task ${id} not found`);
    }

    const blueprint = await this.workspaceService.findById(task.blueprintId);
    const environment = await this.runtimeEnvironmentService.validate({
      gitInstanceId: blueprint.gitInstanceId,
    });

    if (!environment.valid) {
      await this.eventRepository.create({
        taskId: id,
        eventType: "ENVIRONMENT_VALIDATION_FAILED",
        message: "runtime environment validation failed",
        payloadJson: { errors: environment.errors, warnings: environment.warnings },
      });
      await this.logRepository.create({
        taskId: id,
        level: "ERROR",
        message: `environment validation failed: ${environment.errors.join("; ")}`,
      });
      throw new BadRequestException(`runtime environment invalid: ${environment.errors.join("; ")}`);
    }

    await this.eventRepository.create({
      taskId: id,
      eventType: "ENVIRONMENT_VALIDATED",
      message: "runtime environment validated",
      payloadJson: { warnings: environment.warnings },
    });
    await this.logRepository.create({
      taskId: id,
      level: "INFO",
      message: "runtime environment validated",
    });
    for (const warning of environment.warnings) {
      await this.logRepository.create({
        taskId: id,
        level: "WARN",
        message: warning,
      });
    }

    await this.taskRepository.updateWorkspaceStatus(id, RuntimeWorkspaceStatus.Active);
    const executor = this.executorFactory.create();
    const result = await executor.execute({ taskId: id });
    await this.taskRepository.updateWorkspaceStatus(id, RuntimeWorkspaceStatus.Expired);

    if (result.status === "success") {
      await this.runtimeWorkspaceMetadataService.createFromTask({
        taskId: task.id,
        workspaceName: task.workspaceName,
        rootDir: task.plan.rootDir,
        gitInstanceId: blueprint.gitInstanceId,
        currentBranch: task.plan.actions[0]?.branch || null,
      });
    }

    return result;
  }

  async cleanupTaskWorkspace(id: number) {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`Runtime task ${id} not found`);
    }

    if (task.status === RuntimeTaskStatus.Running) {
      throw new BadRequestException(`Runtime task ${id} is running and cannot be cleaned`);
    }

    const taskRoot = this.runtimeWorkspaceService.getTaskRoot(id);
    try {
      await this.runtimeWorkspaceService.safeRemoveDirectory(id, taskRoot);
    } catch (error) {
      const message = error instanceof Error ? error.message : "safe delete blocked";
      await this.eventRepository.create({
        taskId: id,
        eventType: "SAFE_DELETE_BLOCKED",
        message,
        payloadJson: { targetPath: taskRoot },
      });
      await this.logRepository.create({
        taskId: id,
        level: "ERROR",
        message,
      });
      throw error;
    }

    await this.taskRepository.updateWorkspaceStatus(id, RuntimeWorkspaceStatus.Cleaned);
    await this.runtimeWorkspaceMetadataService.markCleanedByTask(id);
    await this.eventRepository.create({
      taskId: id,
      eventType: "WORKSPACE_CLEANED",
      message: "runtime workspace cleaned",
      payloadJson: { targetPath: taskRoot },
    });
    await this.logRepository.create({
      taskId: id,
      level: "INFO",
      message: `workspace cleaned: ${taskRoot}`,
    });

    return {
      taskId: id,
      workspaceStatus: RuntimeWorkspaceStatus.Cleaned,
    };
  }

  async deleteTask(id: number) {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`Runtime task ${id} not found`);
    }

    if (task.status === RuntimeTaskStatus.Running) {
      throw new BadRequestException(`Runtime task ${id} is running and cannot be deleted`);
    }

    const deleted = await this.taskRepository.deleteById(id);
    if (!deleted) {
      throw new NotFoundException(`Runtime task ${id} not found`);
    }

    return { taskId: id };
  }

  async listWorkspaces() {
    return this.runtimeWorkspaceMetadataService.list();
  }

  async getWorkspaceById(id: number) {
    return this.runtimeWorkspaceMetadataService.getById(id);
  }

  async reopenWorkspace(id: number) {
    return this.runtimeWorkspaceMetadataService.reopen(id);
  }

  async archiveWorkspace(id: number) {
    return this.runtimeWorkspaceMetadataService.archive(id);
  }

  async setWorkspaceFavorite(id: number, favorite: boolean) {
    return this.runtimeWorkspaceMetadataService.setFavorite(id, favorite);
  }

  async openWorkspace(id: number) {
    return this.runtimeWorkspaceMetadataService.openInVSCode(id);
  }

  async openWorkspaceTerminal(id: number) {
    return this.runtimeWorkspaceMetadataService.openTerminal(id);
  }

  async syncWorkspace(id: number) {
    return this.runtimeWorkspaceMetadataService.sync(id);
  }

  async pushWorkspace(
    id: number,
    input: { projectName?: string; projectPath?: string; branch?: string; namespaceId?: number },
  ) {
    return this.runtimeWorkspaceMetadataService.pushWorkspaceToRemote({
      workspaceId: id,
      projectName: input.projectName,
      projectPath: input.projectPath,
      branch: input.branch,
      namespaceId: input.namespaceId,
    });
  }

  async getArchivedWorkspacePackage(id: number) {
    return this.runtimeWorkspaceMetadataService.getArchivedWorkspacePackage(id);
  }

  private async checkGitInstanceExists(id: number): Promise<boolean> {
    try {
      await this.gitInstanceService.getById(id);
      return true;
    } catch {
      return false;
    }
  }
}