import { MigrationInterface, QueryRunner } from "typeorm";

export class AddGitlabCiBuildTaskMetadata20260612000200 implements MigrationInterface {
  name = "AddGitlabCiBuildTaskMetadata20260612000200";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "git_ci_build_task" ADD COLUMN IF NOT EXISTS "task_name" character varying(255) NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "git_ci_build_task" ADD COLUMN IF NOT EXISTS "product_version" character varying(128) NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "git_ci_build_task" ADD COLUMN IF NOT EXISTS "description" text NOT NULL DEFAULT ''`);
    await queryRunner.query(`UPDATE "git_ci_build_task" SET "task_name" = "product_name" WHERE "task_name" = ''`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "git_ci_build_task" DROP COLUMN IF EXISTS "description"`);
    await queryRunner.query(`ALTER TABLE "git_ci_build_task" DROP COLUMN IF EXISTS "product_version"`);
    await queryRunner.query(`ALTER TABLE "git_ci_build_task" DROP COLUMN IF EXISTS "task_name"`);
  }
}
