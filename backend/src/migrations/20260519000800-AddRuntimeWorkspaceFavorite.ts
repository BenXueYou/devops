import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRuntimeWorkspaceFavorite20260519000800 implements MigrationInterface {
  name = "AddRuntimeWorkspaceFavorite20260519000800";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "runtime_workspace" ADD COLUMN "favorite" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(`CREATE INDEX "IDX_runtime_workspace_favorite" ON "runtime_workspace" ("favorite")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_runtime_workspace_favorite"`);
    await queryRunner.query(`ALTER TABLE "runtime_workspace" DROP COLUMN "favorite"`);
  }
}
