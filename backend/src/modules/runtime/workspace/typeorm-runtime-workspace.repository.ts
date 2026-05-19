import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { RuntimeWorkspaceEntity } from "../entities/runtime-workspace.entity";
import { RuntimeWorkspaceLifecycleStatus } from "../state-machine/runtime-workspace-lifecycle-status.enum";
import { RuntimeWorkspace } from "../types/runtime-workspace.type";
import { RuntimeWorkspaceRepository } from "./runtime-workspace.repository";

export class TypeOrmRuntimeWorkspaceRepository implements RuntimeWorkspaceRepository {
  constructor(
    @InjectRepository(RuntimeWorkspaceEntity)
    private readonly repository: Repository<RuntimeWorkspaceEntity>,
  ) {}

  async create(input: {
    taskId: number;
    workspaceName: string;
    rootDir: string;
    gitInstanceId: number;
    status?: RuntimeWorkspaceLifecycleStatus;
    favorite?: boolean;
    currentBranch?: string | null;
    lastSyncAt?: Date | null;
    lastUsedAt?: Date | null;
  }): Promise<RuntimeWorkspace> {
    const entity = this.repository.create({
      taskId: input.taskId,
      workspaceName: input.workspaceName,
      rootDir: input.rootDir,
      gitInstanceId: input.gitInstanceId,
      status: input.status ?? RuntimeWorkspaceLifecycleStatus.Created,
      favorite: input.favorite ?? false,
      currentBranch: input.currentBranch ?? null,
      lastSyncAt: input.lastSyncAt ?? null,
      lastUsedAt: input.lastUsedAt ?? null,
    });

    const saved = await this.repository.save(entity);
    return this.toModel(saved);
  }

  async findAll(): Promise<RuntimeWorkspace[]> {
    const list = await this.repository.find({
      order: { favorite: "DESC", lastUsedAt: "DESC", id: "DESC" },
      take: 200,
    });
    return list.map((item) => this.toModel(item));
  }

  async findById(id: number): Promise<RuntimeWorkspace | null> {
    const entity = await this.repository.findOne({ where: { id } });
    return entity ? this.toModel(entity) : null;
  }

  async findByTaskId(taskId: number): Promise<RuntimeWorkspace | null> {
    const entity = await this.repository.findOne({ where: { taskId } });
    return entity ? this.toModel(entity) : null;
  }

  async updateStatus(id: number, status: RuntimeWorkspaceLifecycleStatus): Promise<RuntimeWorkspace | null> {
    const entity = await this.repository.findOne({ where: { id } });
    if (!entity) {
      return null;
    }

    entity.status = status;
    const saved = await this.repository.save(entity);
    return this.toModel(saved);
  }

  async updateFavorite(id: number, favorite: boolean): Promise<RuntimeWorkspace | null> {
    const entity = await this.repository.findOne({ where: { id } });
    if (!entity) {
      return null;
    }

    entity.favorite = favorite;
    const saved = await this.repository.save(entity);
    return this.toModel(saved);
  }

  async touchLastUsed(id: number): Promise<RuntimeWorkspace | null> {
    const entity = await this.repository.findOne({ where: { id } });
    if (!entity) {
      return null;
    }

    entity.lastUsedAt = new Date();
    entity.status = RuntimeWorkspaceLifecycleStatus.Active;
    const saved = await this.repository.save(entity);
    return this.toModel(saved);
  }

  async updateSyncResult(id: number, currentBranch: string, syncedAt: Date): Promise<RuntimeWorkspace | null> {
    const entity = await this.repository.findOne({ where: { id } });
    if (!entity) {
      return null;
    }

    entity.currentBranch = currentBranch;
    entity.lastSyncAt = syncedAt;
    entity.lastUsedAt = syncedAt;
    entity.status = RuntimeWorkspaceLifecycleStatus.Active;
    const saved = await this.repository.save(entity);
    return this.toModel(saved);
  }

  private toModel(entity: RuntimeWorkspaceEntity): RuntimeWorkspace {
    return {
      id: entity.id,
      taskId: entity.taskId,
      workspaceName: entity.workspaceName,
      rootDir: entity.rootDir,
      gitInstanceId: entity.gitInstanceId,
      favorite: entity.favorite,
      status: entity.status,
      currentBranch: entity.currentBranch,
      lastSyncAt: entity.lastSyncAt ? entity.lastSyncAt.toISOString() : null,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
      lastUsedAt: entity.lastUsedAt ? entity.lastUsedAt.toISOString() : null,
    };
  }
}
