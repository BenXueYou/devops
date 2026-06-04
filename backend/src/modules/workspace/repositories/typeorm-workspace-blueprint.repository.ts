import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { WorkspaceBlueprintEntity } from "../entities/workspace-blueprint.entity";
import { WorkspaceBlueprintProjectEntity } from "../entities/workspace-blueprint-project.entity";
import {
  WorkspaceBlueprint,
  WorkspaceBlueprintCreateInput,
  WorkspaceBlueprintProjectInput,
  WorkspaceBlueprintUpdateInput,
} from "../models/workspace-blueprint.model";
import { WorkspaceBlueprintRepository } from "./workspace-blueprint.repository";

export class TypeOrmWorkspaceBlueprintRepository implements WorkspaceBlueprintRepository {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(WorkspaceBlueprintEntity)
    private readonly blueprintRepository: Repository<WorkspaceBlueprintEntity>,
  ) {}

  async findAll(): Promise<WorkspaceBlueprint[]> {
    const blueprints = await this.blueprintRepository.find({
      relations: { projects: true },
      order: { id: "ASC", projects: { sort: "ASC" } },
    });
    return blueprints.map((blueprint) => this.toModel(blueprint));
  }

  async findById(id: number): Promise<WorkspaceBlueprint | null> {
    const blueprint = await this.blueprintRepository.findOne({
      where: { id },
      relations: { projects: true },
      order: { projects: { sort: "ASC" } },
    });

    return blueprint ? this.toModel(blueprint) : null;
  }

  async create(input: WorkspaceBlueprintCreateInput): Promise<WorkspaceBlueprint> {
    return this.dataSource.transaction(async (manager) => {
      const blueprintRepository = manager.getRepository(WorkspaceBlueprintEntity);
      const projectRepository = manager.getRepository(WorkspaceBlueprintProjectEntity);

      const blueprint = blueprintRepository.create({
        name: input.name,
        description: input.description || "",
        gitInstanceId: input.gitInstanceId,
        createdBy: input.createdBy ?? null,
      });

      const savedBlueprint = await blueprintRepository.save(blueprint);
      await projectRepository.save(this.toProjectEntities(savedBlueprint.id, input.projects));

      const created = await blueprintRepository.findOneOrFail({
        where: { id: savedBlueprint.id },
        relations: { projects: true },
        order: { projects: { sort: "ASC" } },
      });

      return this.toModel(created);
    });
  }

  async update(id: number, input: WorkspaceBlueprintUpdateInput): Promise<WorkspaceBlueprint | null> {
    return this.dataSource.transaction(async (manager) => {
      const blueprintRepository = manager.getRepository(WorkspaceBlueprintEntity);
      const projectRepository = manager.getRepository(WorkspaceBlueprintProjectEntity);
      const blueprint = await blueprintRepository.findOne({ where: { id } });

      if (!blueprint) {
        return null;
      }

      blueprint.name = input.name ?? blueprint.name;
      blueprint.description = input.description ?? blueprint.description;
      blueprint.gitInstanceId = input.gitInstanceId ?? blueprint.gitInstanceId;
      await blueprintRepository.save(blueprint);

      if (input.projects) {
        await projectRepository.delete({ blueprintId: id });
        await projectRepository.save(this.toProjectEntities(id, input.projects));
      }

      const updated = await blueprintRepository.findOneOrFail({
        where: { id },
        relations: { projects: true },
        order: { projects: { sort: "ASC" } },
      });

      return this.toModel(updated);
    });
  }

  async countTaskReferences(id: number): Promise<number> {
    return this.dataSource
      .createQueryBuilder()
      .from("runtime_task", "task")
      .where("task.blueprint_id = :id", { id })
      .getCount();
  }

  async deleteById(id: number): Promise<boolean> {
    const result = await this.blueprintRepository.delete(id);
    return Boolean(result.affected);
  }

  private toProjectEntities(blueprintId: number, projects: WorkspaceBlueprintProjectInput[]) {
    return projects.map((project) =>
      this.dataSource.getRepository(WorkspaceBlueprintProjectEntity).create({
        blueprintId,
        projectId: project.projectId,
        projectName: project.projectName,
        branch: project.branch,
        refType: project.refType || "branch",
        sort: project.order,
      }),
    );
  }

  private toModel(entity: WorkspaceBlueprintEntity): WorkspaceBlueprint {
    return {
      id: entity.id,
      name: entity.name,
      description: entity.description,
      gitInstanceId: entity.gitInstanceId,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
      projects: (entity.projects || [])
        .slice()
        .sort((left, right) => left.sort - right.sort)
        .map((project) => ({
          id: project.id,
          blueprintId: project.blueprintId,
          projectId: project.projectId,
          projectName: project.projectName,
          branch: project.branch,
          refType: project.refType || "branch",
          order: project.sort,
        })),
    };
  }
}
