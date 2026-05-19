import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WorkspaceController } from "./workspace.controller";
import { WorkspaceBlueprintEntity } from "./entities/workspace-blueprint.entity";
import { WorkspaceBlueprintProjectEntity } from "./entities/workspace-blueprint-project.entity";
import { WORKSPACE_BLUEPRINT_REPOSITORY } from "./repositories/workspace-blueprint.repository";
import { TypeOrmWorkspaceBlueprintRepository } from "./repositories/typeorm-workspace-blueprint.repository";
import { WorkspaceService } from "./workspace.service";

@Module({
  imports: [TypeOrmModule.forFeature([WorkspaceBlueprintEntity, WorkspaceBlueprintProjectEntity])],
  controllers: [WorkspaceController],
  providers: [
    WorkspaceService,
    TypeOrmWorkspaceBlueprintRepository,
    {
      provide: WORKSPACE_BLUEPRINT_REPOSITORY,
      useExisting: TypeOrmWorkspaceBlueprintRepository,
    },
  ],
  exports: [WorkspaceService],
})
export class WorkspaceModule {}
