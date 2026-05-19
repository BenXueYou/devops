import { MigrationInterface, QueryRunner } from "typeorm";

export class AddConfigMenu20260519000600 implements MigrationInterface {
  name = "AddConfigMenu20260519000600";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "config_menu" (
        "id" SERIAL NOT NULL,
        "parent_id" integer NOT NULL DEFAULT 0,
        "title" character varying(255) NOT NULL,
        "path" character varying(512) NOT NULL,
        "icon" character varying(255) NOT NULL DEFAULT '',
        "sort" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_config_menu_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(
      `CREATE INDEX "IDX_config_menu_parent_sort" ON "config_menu" ("parent_id", "sort")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_config_menu_parent_sort"`);
    await queryRunner.query(`DROP TABLE "config_menu"`);
  }
}
