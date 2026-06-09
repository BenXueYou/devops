import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigController } from "./config.controller";
import { ConfigService } from "./config.service";
import { ConfigMenuEntity } from "./entities/config-menu.entity";
import { ConfigMenuVersionEntity } from "./entities/config-menu-version.entity";
import { ConfigProductEntity } from "./entities/config-product.entity";

@Module({
  imports: [TypeOrmModule.forFeature([ConfigMenuEntity, ConfigProductEntity, ConfigMenuVersionEntity])],
  controllers: [ConfigController],
  providers: [ConfigService],
})
export class ConfigModule {}
