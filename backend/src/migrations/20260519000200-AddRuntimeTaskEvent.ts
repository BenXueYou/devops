import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRuntimeTaskEvent20260519000200 implements MigrationInterface {
  name = "AddRuntimeTaskEvent20260519000200";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "runtime_task_event" (
        "id" SERIAL NOT NULL,
        "task_id" integer NOT NULL,
        "event_type" character varying(64) NOT NULL,
        "message" text NOT NULL,
        "payload_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_runtime_task_event_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`CREATE INDEX "IDX_runtime_task_event_task_id" ON "runtime_task_event" ("task_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_runtime_task_event_created_at" ON "runtime_task_event" ("created_at")`);
    await queryRunner.query(`
      ALTER TABLE "runtime_task_event"
      ADD CONSTRAINT "FK_runtime_task_event_task_id"
      FOREIGN KEY ("task_id") REFERENCES "runtime_task"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "runtime_task_event" DROP CONSTRAINT "FK_runtime_task_event_task_id"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_runtime_task_event_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_runtime_task_event_task_id"`);
    await queryRunner.query(`DROP TABLE "runtime_task_event"`);
  }
}