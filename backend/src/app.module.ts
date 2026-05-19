import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CommonModule } from "./modules/common/common.module";
import { AuthModule } from "./modules/auth/auth.module";
import { ConfigModule } from "./modules/config/config.module";
import { GitModule } from "./modules/git/git.module";
import { WorkspaceModule } from "./modules/workspace/workspace.module";
import { RuntimeModule } from "./modules/runtime/runtime.module";
import { createTypeOrmOptions } from "./database/typeorm.config";

@Module({
  imports: [
    TypeOrmModule.forRoot(createTypeOrmOptions()),
    CommonModule,
    AuthModule,
    ConfigModule,
    GitModule,
    WorkspaceModule,
    RuntimeModule,
  ],
})
export class AppModule {}
