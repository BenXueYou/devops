import { Module } from "@nestjs/common";
import { MemoryCacheService } from "./cache/memory-cache.service";
import { GitlabClient } from "./clients/gitlab.client";
import { GitlabController } from "./controllers/gitlab.controller";
import { GitlabProvider } from "./providers/gitlab.provider";
import { GitInstanceService } from "./services/git-instance.service";
import { GitProviderFactory } from "./services/git-provider.factory";

@Module({
  controllers: [GitlabController],
  providers: [GitInstanceService, GitProviderFactory, GitlabProvider, GitlabClient, MemoryCacheService],
})
export class GitModule {}
