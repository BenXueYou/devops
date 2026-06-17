import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigController } from "./config.controller";
import { ConfigArtifactService } from "./config-artifact.service";
import { ConfigPublishService } from "./config-publish.service";
import { MenuPublishService } from "./menu-publish.service";
import { ConfigService } from "./config.service";
import { ConfigArtifactEntity } from "./entities/config-artifact.entity";
import { ConfigArtifactFileEntity } from "./entities/config-artifact-file.entity";
import { ConfigI18nEntryEntity } from "./entities/config-i18n-entry.entity";
import { ConfigMenuEntity } from "./entities/config-menu.entity";
import { ConfigMenuVersionEntity } from "./entities/config-menu-version.entity";
import { ConfigProductEntity } from "./entities/config-product.entity";
import { ConfigPublishRecordEntity } from "./entities/config-publish-record.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ConfigMenuEntity,
      ConfigProductEntity,
      ConfigMenuVersionEntity,
      ConfigArtifactEntity,
      ConfigArtifactFileEntity,
      ConfigI18nEntryEntity,
      ConfigPublishRecordEntity,
    ]),
  ],
  controllers: [ConfigController],
  providers: [ConfigService, MenuPublishService, ConfigPublishService, ConfigArtifactService],
})
export class ConfigModule {}
