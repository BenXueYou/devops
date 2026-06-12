import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { GitCiBuildProjectEntity } from "../entities/git-ci-build-project.entity";
import { GitCiBuildTaskEntity } from "../entities/git-ci-build-task.entity";
import { GitCiBuildTaskView, GitCiBuildProjectView, CiBuildTaskStatus } from "../models/ci-build.model";
import { GitProvider } from "../interfaces/git-provider.interface";
import { GitInstanceService } from "./git-instance.service";
import { GitProviderFactory } from "./git-provider.factory";
import { TriggerCiBuildDto } from "../dto/trigger-ci-build.dto";

const RUNNING_PIPELINE_STATUSES = new Set([
  "created",
  "waiting_for_resource",
  "preparing",
  "pending",
  "running",
  "manual",
  "scheduled",
]);
const SUCCESS_PIPELINE_STATUSES = new Set(["success"]);
const FAILED_PIPELINE_STATUSES = new Set(["failed", "canceled"]);

@Injectable()
export class CiBuildService {
  constructor(
    @InjectRepository(GitCiBuildTaskEntity)
    private readonly taskRepository: Repository<GitCiBuildTaskEntity>,
    @InjectRepository(GitCiBuildProjectEntity)
    private readonly projectRepository: Repository<GitCiBuildProjectEntity>,
    private readonly gitInstanceService: GitInstanceService,
    private readonly providerFactory: GitProviderFactory,
  ) {}

  async list(input: { instanceId?: number; page: number; pageSize: number }) {
    const [tasks, total] = await this.taskRepository.findAndCount({
      where: input.instanceId ? { gitInstanceId: input.instanceId } : {},
      relations: { projects: true },
      order: { id: "DESC" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    });

    return {
      items: tasks.map((task) => this.toTaskView(task)),
      page: input.page,
      pageSize: input.pageSize,
      total,
    };
  }

  async getById(id: number): Promise<GitCiBuildTaskView> {
    return this.toTaskView(await this.ensureTask(id));
  }

  async trigger(input: TriggerCiBuildDto): Promise<GitCiBuildTaskView> {
    if (!input.projects.length) {
      throw new BadRequestException("请选择至少一个仓库");
    }

    const taskName = (input.taskName || input.productName).trim();
    const productName = input.productName.trim();
    const productVersion = input.version?.trim() || "";
    if (!taskName) {
      throw new BadRequestException("任务名称不能为空");
    }
    if (!productVersion) {
      throw new BadRequestException("版本不能为空");
    }

    const task = await this.taskRepository.save(
      this.taskRepository.create({
        gitInstanceId: input.instanceId,
        productName,
        taskName,
        productVersion,
        description: input.description?.trim() || "",
        status: "pending",
        triggeredBy: input.triggeredBy?.trim() || null,
        errorMessage: null,
        startedAt: new Date(),
        finishedAt: null,
      }),
    );

    const projects = await this.projectRepository.save(
      input.projects.map((project) =>
        this.projectRepository.create({
          taskId: task.id,
          projectId: project.projectId,
          projectName: project.projectName.trim(),
          pathWithNamespace: project.pathWithNamespace?.trim() || "",
          refName: project.ref.trim(),
          status: "pending",
          errorMessage: null,
          pipelineId: null,
          webUrl: null,
          triggeredAt: null,
          finishedAt: null,
        }),
      ),
    );

    await this.taskRepository.update(task.id, { status: "running" });
    await this.triggerProjectPipelines(input.instanceId, task.id, taskName, productVersion, projects);
    return this.refresh(task.id);
  }

  async rebuild(id: number): Promise<GitCiBuildTaskView> {
    const source = await this.ensureTask(id);
    return this.trigger({
      instanceId: source.gitInstanceId,
      productName: source.productName,
      taskName: source.taskName || source.productName,
      version: source.productVersion,
      description: source.description,
      triggeredBy: source.triggeredBy ?? undefined,
      projects: source.projects.map((project) => ({
        projectId: project.projectId,
        projectName: project.projectName,
        pathWithNamespace: project.pathWithNamespace,
        ref: project.refName,
      })),
    });
  }

  async retryProject(taskId: number, projectRowId: number): Promise<GitCiBuildTaskView> {
    const task = await this.ensureTask(taskId);
    const project = task.projects.find((item) => item.id === projectRowId);
    if (!project) {
      throw new NotFoundException(`CI build project ${projectRowId} not found`);
    }

    await this.taskRepository.update(task.id, {
      status: "running",
      finishedAt: null,
      errorMessage: null,
    });
    await this.projectRepository.update(project.id, {
      status: "pending",
      pipelineId: null,
      webUrl: null,
      errorMessage: null,
      triggeredAt: null,
      finishedAt: null,
    });

    const resetProject = {
      ...project,
      status: "pending",
      pipelineId: null,
      webUrl: null,
      errorMessage: null,
      triggeredAt: null,
      finishedAt: null,
    } as GitCiBuildProjectEntity;

    const instance = await this.gitInstanceService.getById(task.gitInstanceId);
    const provider = this.providerFactory.create(instance);
    await this.triggerProjectPipeline(provider, task.id, task.taskName || task.productName, task.productVersion, resetProject);
    return this.refresh(task.id);
  }

  async refresh(id: number): Promise<GitCiBuildTaskView> {
    const task = await this.ensureTask(id);
    const instance = await this.gitInstanceService.getById(task.gitInstanceId);
    const provider = this.providerFactory.create(instance);

    for (const project of task.projects) {
      if (!project.pipelineId || this.isTerminalPipelineStatus(project.status)) {
        continue;
      }

      try {
        const pipeline = await provider.getPipeline({
          projectId: project.projectId,
          pipelineId: project.pipelineId,
        });
        await this.projectRepository.update(project.id, {
          status: pipeline.status,
          webUrl: pipeline.webUrl ?? project.webUrl,
          finishedAt: this.isTerminalPipelineStatus(pipeline.status) ? new Date() : project.finishedAt,
          errorMessage: null,
        });
      } catch (error) {
        await this.projectRepository.update(project.id, {
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "refresh pipeline failed",
          finishedAt: new Date(),
        });
      }
    }

    const refreshed = await this.ensureTask(id);
    await this.updateTaskAggregateStatus(refreshed);
    return this.getById(id);
  }

  private async triggerProjectPipelines(
    instanceId: number,
    taskId: number,
    taskName: string,
    productVersion: string,
    projects: GitCiBuildProjectEntity[],
  ): Promise<void> {
    const instance = await this.gitInstanceService.getById(instanceId);
    const provider = this.providerFactory.create(instance);

    for (const project of projects) {
      await this.triggerProjectPipeline(provider, taskId, taskName, productVersion, project);
    }
  }

  private async triggerProjectPipeline(
    provider: GitProvider,
    taskId: number,
    taskName: string,
    productVersion: string,
    project: GitCiBuildProjectEntity,
  ): Promise<void> {
    try {
      const pipeline = await provider.triggerPipeline({
        projectId: project.projectId,
        ref: project.refName,
        variables: {
          PRODUCT_NAME: taskName,
          PRODUCT_VERSION: productVersion,
          DEVOPS_BUILD_TASK_ID: String(taskId),
        },
      });

      await this.projectRepository.update(project.id, {
        pipelineId: pipeline.id,
        status: pipeline.status,
        webUrl: pipeline.webUrl ?? null,
        errorMessage: null,
        triggeredAt: new Date(),
        finishedAt: this.isTerminalPipelineStatus(pipeline.status) ? new Date() : null,
      });
    } catch (error) {
      await this.projectRepository.update(project.id, {
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "trigger pipeline failed",
        triggeredAt: new Date(),
        finishedAt: new Date(),
      });
    }
  }

  private async ensureTask(id: number): Promise<GitCiBuildTaskEntity> {
    const task = await this.taskRepository.findOne({
      where: { id },
      relations: { projects: true },
      order: { projects: { id: "ASC" } },
    });
    if (!task) {
      throw new NotFoundException(`CI build task ${id} not found`);
    }
    task.projects = task.projects ?? [];
    return task;
  }

  private async updateTaskAggregateStatus(task: GitCiBuildTaskEntity): Promise<void> {
    const projectStatuses = task.projects.map((project) => project.status);
    const status = this.deriveTaskStatus(projectStatuses);
    const allDone = status !== "running" && status !== "pending";
    const errorMessage =
      status === "failed" || status === "partial"
        ? task.projects.find((project) => project.errorMessage)?.errorMessage ?? null
        : null;

    await this.taskRepository.update(task.id, {
      status,
      errorMessage,
      finishedAt: allDone ? task.finishedAt ?? new Date() : null,
    });
  }

  private deriveTaskStatus(projectStatuses: string[]): CiBuildTaskStatus {
    if (!projectStatuses.length) {
      return "pending";
    }

    if (projectStatuses.some((status) => RUNNING_PIPELINE_STATUSES.has(status))) {
      return "running";
    }

    const successCount = projectStatuses.filter((status) => SUCCESS_PIPELINE_STATUSES.has(status)).length;
    const failedCount = projectStatuses.filter((status) => FAILED_PIPELINE_STATUSES.has(status)).length;

    if (successCount === projectStatuses.length) {
      return "success";
    }

    if (failedCount === projectStatuses.length) {
      return "failed";
    }

    return "partial";
  }

  private isTerminalPipelineStatus(status: string): boolean {
    return !RUNNING_PIPELINE_STATUSES.has(status);
  }

  private toTaskView(task: GitCiBuildTaskEntity): GitCiBuildTaskView {
    const projects = (task.projects ?? []).slice().sort((left, right) => left.id - right.id).map((project) => this.toProjectView(project));
    return {
      id: task.id,
      gitInstanceId: task.gitInstanceId,
      productName: task.productName,
      taskName: task.taskName || task.productName,
      version: task.productVersion || "",
      description: task.description || "",
      status: task.status as CiBuildTaskStatus,
      triggeredBy: task.triggeredBy,
      errorMessage: task.errorMessage,
      startedAt: task.startedAt ? task.startedAt.toISOString() : null,
      finishedAt: task.finishedAt ? task.finishedAt.toISOString() : null,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
      projectCount: projects.length,
      successCount: projects.filter((project) => SUCCESS_PIPELINE_STATUSES.has(project.status)).length,
      failedCount: projects.filter((project) => FAILED_PIPELINE_STATUSES.has(project.status)).length,
      runningCount: projects.filter((project) => RUNNING_PIPELINE_STATUSES.has(project.status)).length,
      projects,
    };
  }

  private toProjectView(project: GitCiBuildProjectEntity): GitCiBuildProjectView {
    return {
      id: project.id,
      taskId: project.taskId,
      projectId: project.projectId,
      projectName: project.projectName,
      pathWithNamespace: project.pathWithNamespace,
      ref: project.refName,
      pipelineId: project.pipelineId,
      status: project.status,
      webUrl: project.webUrl,
      errorMessage: project.errorMessage,
      triggeredAt: project.triggeredAt ? project.triggeredAt.toISOString() : null,
      finishedAt: project.finishedAt ? project.finishedAt.toISOString() : null,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    };
  }
}
