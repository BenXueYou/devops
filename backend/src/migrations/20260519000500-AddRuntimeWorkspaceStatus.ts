import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRuntimeWorkspaceStatus20260519000500 implements MigrationInterface {
  name = "AddRuntimeWorkspaceStatus20260519000500";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "ALTER TABLE \"runtime_task\" ADD COLUMN \"workspace_status\" character varying(32) NOT NULL DEFAULT 'created'",
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("ALTER TABLE \"runtime_task\" DROP COLUMN \"workspace_status\"");
  }
}
