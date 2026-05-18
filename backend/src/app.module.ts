import { Module } from "@nestjs/common";
import { CommonModule } from "./modules/common/common.module";
import { AuthModule } from "./modules/auth/auth.module";
import { ConfigModule } from "./modules/config/config.module";
import { GitModule } from "./modules/git/git.module";
import { WorkspaceModule } from "./modules/workspace/workspace.module";

@Module({
  imports: [CommonModule, AuthModule, ConfigModule, GitModule, WorkspaceModule],
})
export class AppModule {}
