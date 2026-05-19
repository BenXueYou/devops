import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRuntimeTask20260519000100 implements MigrationInterface {
  name = "AddRuntimeTask20260519000100";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "runtime_task" (
        "id" SERIAL NOT NULL,
        "blueprint_id" integer NOT NULL,
        "status" character varying(32) NOT NULL,
        "workspace_name" character varying(255) NOT NULL,
        "plan_json" jsonb NOT NULL,
        "validation_json" jsonb NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "started_at" TIMESTAMPTZ,
        "finished_at" TIMESTAMPTZ,
        "error_message" text,
        CONSTRAINT "PK_runtime_task_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`CREATE INDEX "IDX_runtime_task_blueprint_id" ON "runtime_task" ("blueprint_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_runtime_task_status" ON "runtime_task" ("status")`);
    await queryRunner.query(`
      ALTER TABLE "runtime_task"
      ADD CONSTRAINT "FK_runtime_task_blueprint_id"
      FOREIGN KEY ("blueprint_id") REFERENCES "workspace_blueprint"("id")
      ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "runtime_task" DROP CONSTRAINT "FK_runtime_task_blueprint_id"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_runtime_task_status"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_runtime_task_blueprint_id"`);
    await queryRunner.query(`DROP TABLE "runtime_task"`);
  }
}