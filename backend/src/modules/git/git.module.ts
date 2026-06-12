import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { MemoryCacheService } from "./cache/memory-cache.service";
import { GitlabClient } from "./clients/gitlab.client";
import { GitlabCiController } from "./controllers/gitlab-ci.controller";
import { GitlabController } from "./controllers/gitlab.controller";
import { GitCiBuildProjectEntity } from "./entities/git-ci-build-project.entity";
import { GitCiBuildTaskEntity } from "./entities/git-ci-build-task.entity";
import { GitInstanceEntity } from "./entities/git-instance.entity";
import { GitlabProvider } from "./providers/gitlab.provider";
import { GIT_INSTANCE_REPOSITORY } from "./repositories/git-instance.repository";
import { TypeOrmGitInstanceRepository } from "./repositories/typeorm-git-instance.repository";
import { CiBuildService } from "./services/ci-build.service";
import { CryptoService } from "./services/crypto.service";
import { GitInstanceService } from "./services/git-instance.service";
import { GitProviderFactory } from "./services/git-provider.factory";

@Module({
  imports: [TypeOrmModule.forFeature([GitInstanceEntity, GitCiBuildTaskEntity, GitCiBuildProjectEntity])],
  controllers: [GitlabController, GitlabCiController],
  providers: [
    GitInstanceService,
    CiBuildService,
    GitProviderFactory,
    GitlabProvider,
    GitlabClient,
    MemoryCacheService,
    CryptoService,
    TypeOrmGitInstanceRepository,
    {
      provide: GIT_INSTANCE_REPOSITORY,
      useExisting: TypeOrmGitInstanceRepository,
    },
  ],
  exports: [GitInstanceService, GitProviderFactory],
})
export class GitModule {}
