import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { CreateBlueprintDto } from "./dto/create-blueprint.dto";
import { ImportBlueprintDto } from "./dto/import-blueprint.dto";
import { UpdateBlueprintDto } from "./dto/update-blueprint.dto";
import { WorkspaceBlueprint } from "./models/workspace-blueprint.model";
import {
  WorkspaceBlueprintRepository,
  WORKSPACE_BLUEPRINT_REPOSITORY,
} from "./repositories/workspace-blueprint.repository";

@Injectable()
export class WorkspaceService {
  constructor(
    @Inject(WORKSPACE_BLUEPRINT_REPOSITORY)
    private readonly repository: WorkspaceBlueprintRepository,
  ) {}

  async list() {
    const blueprints = await this.repository.findAll();
    return blueprints.map((item) => this.toView(item));
  }

  async create(input: CreateBlueprintDto) {
    const blueprint = await this.repository.create({
      name: input.name,
      description: input.description,
      gitInstanceId: input.gitInstanceId,
      projects: input.projects,
    });

    return this.toView(blueprint);
  }

  async update(input: UpdateBlueprintDto) {
    const blueprint = await this.repository.update(input.id, {
      name: input.name,
      description: input.description,
      gitInstanceId: input.gitInstanceId,
      projects: input.projects,
    });

    if (!blueprint) {
      throw new NotFoundException(`Workspace blueprint ${input.id} not found`);
    }

    return this.toView(blueprint);
  }

  async delete(id: number) {
    const referenceCount = await this.repository.countTaskReferences(id);
    if (referenceCount > 0) {
      throw new ConflictException(
        `模板 ${id} 已被 ${referenceCount} 条运行任务引用，无法删除。请先清理相关任务记录后再试。`,
      );
    }

    const deleted = await this.repository.deleteById(id);
    if (!deleted) {
      throw new NotFoundException(`Workspace blueprint ${id} not found`);
    }

    return { id };
  }

  async exportJson(id: number) {
    const view = this.toView(await this.getBlueprint(id));
    return {
      workspaceName: view.name,
      gitInstanceId: view.gitInstanceId,
      description: view.description,
      projects: view.projects.map((item) => ({
        projectId: item.projectId,
        name: item.projectName,
        branch: item.branch,
        refType: item.refType,
      })),
    };
  }

  async findById(id: number) {
    return this.toView(await this.getBlueprint(id));
  }

  async importJson(input: ImportBlueprintDto) {
    const createInput: CreateBlueprintDto = {
      name: input.workspaceName,
      description: input.description,
      gitInstanceId: input.gitInstanceId,
      projects: input.projects.map((item, index) => ({
        projectId: item.projectId,
        projectName: item.name,
        branch: item.branch,
        refType: item.refType || "branch",
        order: index + 1,
      })),
    };

    return this.create(createInput);
  }

  private async getBlueprint(id: number) {
    const blueprint = await this.repository.findById(id);
    if (!blueprint) {
      throw new NotFoundException(`Workspace blueprint ${id} not found`);
    }

    return blueprint;
  }

  private toView(blueprint: WorkspaceBlueprint) {
    const projects = blueprint.projects
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((item) => ({
        id: item.id,
        projectId: item.projectId,
        projectName: item.projectName,
        branch: item.branch,
        refType: item.refType,
        order: item.order,
      }));

    return {
      id: blueprint.id,
      name: blueprint.name,
      description: blueprint.description,
      gitInstanceId: blueprint.gitInstanceId,
      createdAt: blueprint.createdAt,
      updatedAt: blueprint.updatedAt,
      projects,
    };
  }
}
