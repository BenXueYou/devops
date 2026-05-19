import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRuntimeTaskProgress20260519000400 implements MigrationInterface {
  name = "AddRuntimeTaskProgress20260519000400";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("ALTER TABLE \"runtime_task\" ADD COLUMN \"progress\" character varying(50) NOT NULL DEFAULT 'queued'");
    await queryRunner.query("ALTER TABLE \"runtime_task\" ADD COLUMN \"progress_message\" text");
    await queryRunner.query("ALTER TABLE \"runtime_task_event\" ADD COLUMN \"progress\" character varying(50)");
    await queryRunner.query("ALTER TABLE \"runtime_task_log\" ADD COLUMN \"progress\" character varying(50)");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("ALTER TABLE \"runtime_task_log\" DROP COLUMN \"progress\"");
    await queryRunner.query("ALTER TABLE \"runtime_task_event\" DROP COLUMN \"progress\"");
    await queryRunner.query("ALTER TABLE \"runtime_task\" DROP COLUMN \"progress_message\"");
    await queryRunner.query("ALTER TABLE \"runtime_task\" DROP COLUMN \"progress\"");
  }
}
