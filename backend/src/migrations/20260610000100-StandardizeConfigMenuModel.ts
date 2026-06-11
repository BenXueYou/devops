import { MigrationInterface, QueryRunner } from "typeorm";

export class StandardizeConfigMenuModel20260610000100 implements MigrationInterface {
  name = "StandardizeConfigMenuModel20260610000100";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "config_menu" ADD COLUMN IF NOT EXISTS "app_id" character varying(128) NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "config_menu" ADD COLUMN IF NOT EXISTS "app_name" character varying(255) NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "config_menu" ADD COLUMN IF NOT EXISTS "stable_id" character varying(128) NOT NULL DEFAULT ''`);
    await queryRunner.query(`
      UPDATE "config_menu"
      SET "type" = CASE "type"
        WHEN 'app' THEN 'APP'
        WHEN 'directory' THEN 'DIR'
        WHEN 'menu' THEN 'MENU'
        WHEN 'button' THEN 'BUTTON'
        ELSE "type"
      END
    `);
    await queryRunner.query(`ALTER TABLE "config_menu" ALTER COLUMN "type" SET DEFAULT 'MENU'`);
    await queryRunner.query(`UPDATE "config_menu" SET "stable_id" = "id"::text WHERE "stable_id" = ''`);
    await queryRunner.query(`
      UPDATE "config_menu"
      SET
        "app_id" = COALESCE(NULLIF("app_id", ''), "id"::text),
        "app_name" = COALESCE(NULLIF("app_name", ''), "title")
      WHERE "type" = 'APP'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "config_menu"
      SET "type" = CASE "type"
        WHEN 'APP' THEN 'app'
        WHEN 'DIR' THEN 'directory'
        WHEN 'MENU' THEN 'menu'
        WHEN 'BUTTON' THEN 'button'
        ELSE "type"
      END
    `);
    await queryRunner.query(`ALTER TABLE "config_menu" ALTER COLUMN "type" SET DEFAULT 'menu'`);
    await queryRunner.query(`ALTER TABLE "config_menu" DROP COLUMN IF EXISTS "stable_id"`);
    await queryRunner.query(`ALTER TABLE "config_menu" DROP COLUMN IF EXISTS "app_name"`);
    await queryRunner.query(`ALTER TABLE "config_menu" DROP COLUMN IF EXISTS "app_id"`);
  }
}
