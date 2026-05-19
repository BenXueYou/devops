import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRuntimeWorkspace20260519000700 implements MigrationInterface {
  name = "AddRuntimeWorkspace20260519000700";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "runtime_workspace" (
        "id" SERIAL NOT NULL,
        "task_id" integer NOT NULL,
        "workspace_name" character varying(255) NOT NULL,
        "root_dir" character varying(1024) NOT NULL,
        "git_instance_id" integer NOT NULL,
        "status" character varying(32) NOT NULL DEFAULT 'created',
        "current_branch" character varying(255),
        "last_sync_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "last_used_at" TIMESTAMPTZ,
        CONSTRAINT "PK_runtime_workspace_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_runtime_workspace_task_id_unique" ON "runtime_workspace" ("task_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_runtime_workspace_status" ON "runtime_workspace" ("status")`);
    await queryRunner.query(`CREATE INDEX "IDX_runtime_workspace_last_used_at" ON "runtime_workspace" ("last_used_at")`);
    await queryRunner.query(`
      ALTER TABLE "runtime_workspace"
      ADD CONSTRAINT "FK_runtime_workspace_task_id"
      FOREIGN KEY ("task_id") REFERENCES "runtime_task"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "runtime_workspace" DROP CONSTRAINT "FK_runtime_workspace_task_id"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_runtime_workspace_last_used_at"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_runtime_workspace_status"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_runtime_workspace_task_id_unique"`);
    await queryRunner.query(`DROP TABLE "runtime_workspace"`);
  }
}
