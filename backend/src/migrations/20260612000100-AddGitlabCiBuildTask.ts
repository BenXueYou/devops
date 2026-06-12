import { MigrationInterface, QueryRunner } from "typeorm";

export class AddGitlabCiBuildTask20260612000100 implements MigrationInterface {
  name = "AddGitlabCiBuildTask20260612000100";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "git_ci_build_task" (
        "id" SERIAL NOT NULL,
        "git_instance_id" integer NOT NULL,
        "product_name" character varying(255) NOT NULL,
        "status" character varying(32) NOT NULL DEFAULT 'pending',
        "triggered_by" character varying(255),
        "error_message" text,
        "started_at" TIMESTAMP WITH TIME ZONE,
        "finished_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_git_ci_build_task" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "git_ci_build_project" (
        "id" SERIAL NOT NULL,
        "task_id" integer NOT NULL,
        "project_id" integer NOT NULL,
        "project_name" character varying(255) NOT NULL,
        "path_with_namespace" character varying(512) NOT NULL DEFAULT '',
        "ref_name" character varying(255) NOT NULL,
        "pipeline_id" integer,
        "status" character varying(32) NOT NULL DEFAULT 'pending',
        "web_url" character varying(1024),
        "error_message" text,
        "triggered_at" TIMESTAMP WITH TIME ZONE,
        "finished_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_git_ci_build_project" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "git_ci_build_project"
      ADD CONSTRAINT "FK_git_ci_build_project_task"
      FOREIGN KEY ("task_id") REFERENCES "git_ci_build_task"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_git_ci_build_task_instance" ON "git_ci_build_task" ("git_instance_id")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_git_ci_build_project_task" ON "git_ci_build_project" ("task_id")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_git_ci_build_project_pipeline" ON "git_ci_build_project" ("pipeline_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_git_ci_build_project_pipeline"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_git_ci_build_project_task"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_git_ci_build_task_instance"`);
    await queryRunner.query(`ALTER TABLE "git_ci_build_project" DROP CONSTRAINT IF EXISTS "FK_git_ci_build_project_task"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "git_ci_build_project"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "git_ci_build_task"`);
  }
}
