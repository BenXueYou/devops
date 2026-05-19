import { InjectRepository } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { Repository } from "typeorm";
import { RuntimeTaskEntity } from "../entities/runtime-task.entity";
import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";
import { RuntimeTaskStatus } from "../state-machine/runtime-task-status.enum";
import { RuntimeWorkspaceStatus } from "../state-machine/runtime-workspace-status.enum";
import { RuntimePlan } from "../types/runtime-plan.type";
import { RuntimeTask, RuntimeTaskSummary } from "../types/runtime-task.type";
import { RuntimeValidationResult } from "../types/validation-result.type";
import { RuntimeTaskRepository } from "./runtime-task.repository";

export class TypeOrmRuntimeTaskRepository implements RuntimeTaskRepository {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(RuntimeTaskEntity)
    private readonly repository: Repository<RuntimeTaskEntity>,
  ) {}

  async create(input: {
    blueprintId: number;
    workspaceName: string;
    status: RuntimeTaskStatus;
    plan: RuntimePlan;
    validation: RuntimeValidationResult;
    errorMessage?: string | null;
    progress?: RuntimeTaskProgress;
    progressMessage?: string | null;
    workspaceStatus?: RuntimeWorkspaceStatus;
  }): Promise<RuntimeTask> {
    const entity = this.repository.create({
      blueprintId: input.blueprintId,
      workspaceName: input.workspaceName,
      status: input.status,
      planJson: input.plan as unknown as Record<string, unknown>,
      validationJson: input.validation as unknown as Record<string, unknown>,
      startedAt: null,
      finishedAt: null,
      errorMessage: input.errorMessage || null,
      progress: input.progress ?? RuntimeTaskProgress.Queued,
      progressMessage: input.progressMessage ?? null,
      workspaceStatus: input.workspaceStatus ?? RuntimeWorkspaceStatus.Created,
    });

    const saved = await this.repository.save(entity);
    return this.toModel(saved);
  }

  async findAll(): Promise<RuntimeTaskSummary[]> {
    const tasks = await this.repository.find({
      order: { id: "DESC" },
      take: 100,
    });

    return tasks.map((task) => ({
      id: task.id,
      workspaceName: task.workspaceName,
      status: task.status as RuntimeTaskStatus,
      progress: task.progress as RuntimeTaskProgress,
      progressMessage: task.progressMessage,
      workspaceStatus: task.workspaceStatus as RuntimeWorkspaceStatus,
      createdAt: task.createdAt.toISOString(),
    }));
  }

  async findById(id: number): Promise<RuntimeTask | null> {
    const task = await this.repository.findOne({ where: { id } });
    if (!task) {
      return null;
    }

    return this.toModel(task);
  }

  async updateStatus(
    id: number,
    status: RuntimeTaskStatus,
    errorMessage?: string | null,
    progress?: RuntimeTaskProgress,
    progressMessage?: string | null,
  ): Promise<RuntimeTask | null> {
    const task = await this.repository.findOne({ where: { id } });
    if (!task) {
      return null;
    }

    task.status = status;
    task.errorMessage = errorMessage ?? null;
    if (progress) {
      task.progress = progress;
    }
    if (typeof progressMessage !== "undefined") {
      task.progressMessage = progressMessage;
    }

    if (status === RuntimeTaskStatus.Running && !task.startedAt) {
      task.startedAt = new Date();
    }

    if ([RuntimeTaskStatus.Success, RuntimeTaskStatus.Failed, RuntimeTaskStatus.Cancelled].includes(status)) {
      task.finishedAt = new Date();
    }

    const saved = await this.repository.save(task);
    return this.toModel(saved);
  }

  async updateProgress(id: number, progress: RuntimeTaskProgress, progressMessage?: string | null): Promise<RuntimeTask | null> {
    const task = await this.repository.findOne({ where: { id } });
    if (!task) {
      return null;
    }

    task.progress = progress;
    task.progressMessage = progressMessage ?? null;

    const saved = await this.repository.save(task);
    return this.toModel(saved);
  }

  async updatePlan(id: number, plan: RuntimePlan): Promise<RuntimeTask | null> {
    const task = await this.repository.findOne({ where: { id } });
    if (!task) {
      return null;
    }

    task.planJson = plan as unknown as Record<string, unknown>;
    const saved = await this.repository.save(task);
    return this.toModel(saved);
  }

  async updateWorkspaceStatus(id: number, workspaceStatus: RuntimeWorkspaceStatus): Promise<RuntimeTask | null> {
    const task = await this.repository.findOne({ where: { id } });
    if (!task) {
      return null;
    }

    task.workspaceStatus = workspaceStatus;
    const saved = await this.repository.save(task);
    return this.toModel(saved);
  }

  async deleteById(id: number): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      await manager.createQueryBuilder().delete().from("runtime_workspace").where("task_id = :id", { id }).execute();
      await manager.createQueryBuilder().delete().from("runtime_task_event").where("task_id = :id", { id }).execute();
      await manager.createQueryBuilder().delete().from("runtime_task_log").where("task_id = :id", { id }).execute();

      const result = await manager.createQueryBuilder().delete().from("runtime_task").where("id = :id", { id }).execute();
      return Boolean(result.affected);
    });
  }

  private toModel(entity: RuntimeTaskEntity): RuntimeTask {
    return {
      id: entity.id,
      blueprintId: entity.blueprintId,
      workspaceName: entity.workspaceName,
      status: entity.status,
      plan: entity.planJson as unknown as RuntimePlan,
      validation: entity.validationJson as unknown as RuntimeValidationResult,
      createdAt: entity.createdAt.toISOString(),
      startedAt: entity.startedAt ? entity.startedAt.toISOString() : null,
      finishedAt: entity.finishedAt ? entity.finishedAt.toISOString() : null,
      errorMessage: entity.errorMessage,
      progress: entity.progress,
      progressMessage: entity.progressMessage,
      workspaceStatus: entity.workspaceStatus,
    };
  }
}