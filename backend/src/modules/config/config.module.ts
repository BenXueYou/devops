import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigController } from "./config.controller";
import { ConfigService } from "./config.service";
import { ConfigMenuEntity } from "./entities/config-menu.entity";

@Module({
  imports: [TypeOrmModule.forFeature([ConfigMenuEntity])],
  controllers: [ConfigController],
  providers: [ConfigService],
})
export class ConfigModule {}
