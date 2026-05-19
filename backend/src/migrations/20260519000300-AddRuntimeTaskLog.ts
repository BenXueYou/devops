import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRuntimeTaskLog20260519000300 implements MigrationInterface {
  name = "AddRuntimeTaskLog20260519000300";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "runtime_task_log" (
        "id" SERIAL NOT NULL,
        "task_id" integer NOT NULL,
        "level" character varying(16) NOT NULL,
        "message" text NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_runtime_task_log_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`CREATE INDEX "IDX_runtime_task_log_task_id" ON "runtime_task_log" ("task_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_runtime_task_log_created_at" ON "runtime_task_log" ("created_at")`);
    await queryRunner.query(`
      ALTER TABLE "runtime_task_log"
      ADD CONSTRAINT "FK_runtime_task_log_task_id"
      FOREIGN KEY ("task_id") REFERENCES "runtime_task"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "runtime_task_log" DROP CONSTRAINT "FK_runtime_task_log_task_id"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_runtime_task_log_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_runtime_task_log_task_id"`);
    await queryRunner.query(`DROP TABLE "runtime_task_log"`);
  }
}