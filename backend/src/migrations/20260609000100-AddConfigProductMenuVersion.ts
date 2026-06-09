import { MigrationInterface, QueryRunner } from "typeorm";

export class AddConfigProductMenuVersion20260609000100 implements MigrationInterface {
  name = "AddConfigProductMenuVersion20260609000100";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "config_product" (
        "id" SERIAL NOT NULL,
        "code" character varying(128) NOT NULL,
        "name" character varying(255) NOT NULL,
        "description" text NOT NULL DEFAULT '',
        "enabled" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_config_product_code" UNIQUE ("code"),
        CONSTRAINT "PK_config_product_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "config_menu_version" (
        "id" SERIAL NOT NULL,
        "product_id" integer NOT NULL,
        "version" character varying(64) NOT NULL,
        "name" character varying(255) NOT NULL,
        "status" character varying(32) NOT NULL DEFAULT 'draft',
        "base_version_id" integer,
        "is_default" boolean NOT NULL DEFAULT false,
        "published_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_config_menu_version_product_version" UNIQUE ("product_id", "version"),
        CONSTRAINT "PK_config_menu_version_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      INSERT INTO "config_product" ("code", "name", "description", "enabled")
      VALUES ('default-product', '默认产品项目', '历史菜单配置自动迁移生成', true)
      ON CONFLICT ("code") DO NOTHING
    `);

    await queryRunner.query(`
      INSERT INTO "config_menu_version" ("product_id", "version", "name", "status", "is_default")
      SELECT p."id", '1.0.0', '默认菜单版本', 'draft', true
      FROM "config_product" p
      WHERE p."code" = 'default-product'
        AND NOT EXISTS (
          SELECT 1 FROM "config_menu_version" v
          WHERE v."product_id" = p."id" AND v."version" = '1.0.0'
        )
    `);

    await queryRunner.query(`ALTER TABLE "config_menu" ADD COLUMN IF NOT EXISTS "product_id" integer`);
    await queryRunner.query(`ALTER TABLE "config_menu" ADD COLUMN IF NOT EXISTS "version_id" integer`);
    await queryRunner.query(`
      UPDATE "config_menu" m
      SET
        "product_id" = p."id",
        "version_id" = v."id",
        "icon" = COALESCE(m."icon", '')
      FROM "config_product" p, "config_menu_version" v
      WHERE p."code" = 'default-product'
        AND v."product_id" = p."id"
        AND v."version" = '1.0.0'
        AND (m."product_id" IS NULL OR m."version_id" IS NULL OR m."icon" IS NULL)
    `);
    await queryRunner.query(`ALTER TABLE "config_menu" ALTER COLUMN "product_id" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "config_menu" ALTER COLUMN "product_id" SET DEFAULT 1`);
    await queryRunner.query(`ALTER TABLE "config_menu" ALTER COLUMN "version_id" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "config_menu" ALTER COLUMN "version_id" SET DEFAULT 1`);
    await queryRunner.query(`ALTER TABLE "config_menu" ALTER COLUMN "icon" SET DEFAULT ''`);
    await queryRunner.query(`UPDATE "config_menu" SET "icon" = '' WHERE "icon" IS NULL`);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_config_menu_context_parent_sort" ON "config_menu" ("product_id", "version_id", "parent_id", "sort")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_config_menu_context_parent_sort"`);
    await queryRunner.query(`ALTER TABLE "config_menu" DROP COLUMN IF EXISTS "version_id"`);
    await queryRunner.query(`ALTER TABLE "config_menu" DROP COLUMN IF EXISTS "product_id"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "config_menu_version"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "config_product"`);
  }
}
