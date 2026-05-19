import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { GitModule } from "../git/git.module";
import { RuntimeTaskLogEntity } from "./entities/runtime-task-log.entity";
import { RuntimeTaskEventEntity } from "./entities/runtime-task-event.entity";
import { RuntimeWorkspaceEntity } from "./entities/runtime-workspace.entity";
import { WorkspaceModule } from "../workspace/workspace.module";
import { RuntimeTaskEntity } from "./entities/runtime-task.entity";
import { RuntimeEnvironmentService } from "./environment/runtime-environment.service";
import { RuntimeWorkspaceService } from "./environment/runtime-workspace.service";
import { PlanValidator } from "./planner/plan-validator";
import { TargetDirBuilder } from "./planner/target-dir-builder";
import { RUNTIME_TASK_REPOSITORY } from "./repositories/runtime-task.repository";
import { RUNTIME_TASK_EVENT_REPOSITORY } from "./repositories/runtime-task-event.repository";
import { RUNTIME_TASK_LOG_REPOSITORY } from "./repositories/runtime-task-log.repository";
import { TypeOrmRuntimeTaskEventRepository } from "./repositories/typeorm-runtime-task-event.repository";
import { TypeOrmRuntimeTaskLogRepository } from "./repositories/typeorm-runtime-task-log.repository";
import { TypeOrmRuntimeTaskRepository } from "./repositories/typeorm-runtime-task.repository";
import { RUNTIME_WORKSPACE_REPOSITORY } from "./workspace/runtime-workspace.repository";
import { RuntimeWorkspaceMetadataService } from "./workspace/runtime-workspace.service";
import { TypeOrmRuntimeWorkspaceRepository } from "./workspace/typeorm-runtime-workspace.repository";
import { LocalShellGitExecutor } from "./executor/local-shell.executor";
import { RuntimeExecutorFactory } from "./executor/executor.factory";
import { RuntimeTaskStateMachine } from "./state-machine/runtime-task-state-machine";
import { RuntimeTaskTransitionService } from "./state-machine/runtime-task-transition.service";
import { RetryExecutor } from "./retry/retry-executor";
import { WorkspacePlanner } from "./planner/workspace-planner";
import { RuntimeController } from "./runtime.controller";
import { RuntimeService } from "./runtime.service";
import { BranchValidator } from "./validator/branch-validator";
import { DirectoryValidator } from "./validator/directory-validator";
import { ProjectAccessValidator } from "./validator/project-access-validator";
import { RuntimeValidatorService } from "./validator/runtime-validator.service";
import { WorkspaceNameValidator } from "./validator/workspace-name-validator";

@Module({
  imports: [
    WorkspaceModule,
    GitModule,
    TypeOrmModule.forFeature([RuntimeTaskEntity, RuntimeTaskEventEntity, RuntimeTaskLogEntity, RuntimeWorkspaceEntity]),
  ],
  controllers: [RuntimeController],
  providers: [
    RuntimeService,
    RuntimeWorkspaceMetadataService,
    WorkspacePlanner,
    RuntimeWorkspaceService,
    RuntimeEnvironmentService,
    PlanValidator,
    TargetDirBuilder,
    RuntimeValidatorService,
    DirectoryValidator,
    BranchValidator,
    ProjectAccessValidator,
    WorkspaceNameValidator,
    RuntimeTaskStateMachine,
    RuntimeTaskTransitionService,
    RetryExecutor,
    RuntimeExecutorFactory,
    LocalShellGitExecutor,
    TypeOrmRuntimeTaskRepository,
    TypeOrmRuntimeTaskEventRepository,
    TypeOrmRuntimeTaskLogRepository,
    TypeOrmRuntimeWorkspaceRepository,
    {
      provide: RUNTIME_TASK_REPOSITORY,
      useExisting: TypeOrmRuntimeTaskRepository,
    },
    {
      provide: RUNTIME_TASK_EVENT_REPOSITORY,
      useExisting: TypeOrmRuntimeTaskEventRepository,
    },
    {
      provide: RUNTIME_TASK_LOG_REPOSITORY,
      useExisting: TypeOrmRuntimeTaskLogRepository,
    },
    {
      provide: RUNTIME_WORKSPACE_REPOSITORY,
      useExisting: TypeOrmRuntimeWorkspaceRepository,
    },
  ],
})
export class RuntimeModule {}