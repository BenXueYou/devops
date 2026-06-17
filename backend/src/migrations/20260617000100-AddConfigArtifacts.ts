import { MigrationInterface, QueryRunner } from "typeorm";

export class AddConfigArtifacts20260617000100 implements MigrationInterface {
  name = "AddConfigArtifacts20260617000100";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "config_artifact" (
        "id" SERIAL NOT NULL,
        "product_id" integer NOT NULL,
        "type" character varying(32) NOT NULL,
        "env" character varying(32) NOT NULL,
        "version" character varying(64) NOT NULL,
        "name" character varying(255) NOT NULL,
        "status" character varying(32) NOT NULL DEFAULT 'draft',
        "description" text NOT NULL DEFAULT '',
        "default_locale" character varying(32),
        "output_format" character varying(32) NOT NULL DEFAULT 'flat',
        "published_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_config_artifact_scope" UNIQUE ("product_id", "type", "env", "version", "name"),
        CONSTRAINT "PK_config_artifact_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "config_artifact_file" (
        "id" SERIAL NOT NULL,
        "artifact_id" integer NOT NULL,
        "file_path" character varying(512) NOT NULL,
        "file_name" character varying(255) NOT NULL,
        "content_type" character varying(128) NOT NULL,
        "content" text NOT NULL,
        "content_hash" character varying(64) NOT NULL,
        "sort" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_config_artifact_file_path" UNIQUE ("artifact_id", "file_path"),
        CONSTRAINT "PK_config_artifact_file_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "config_i18n_entry" (
        "id" SERIAL NOT NULL,
        "artifact_id" integer NOT NULL,
        "key" character varying(255) NOT NULL,
        "namespace" character varying(128) NOT NULL DEFAULT '',
        "module" character varying(128) NOT NULL DEFAULT '',
        "description" text NOT NULL DEFAULT '',
        "enabled" boolean NOT NULL DEFAULT true,
        "values" jsonb NOT NULL DEFAULT '{}',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_config_i18n_entry_key" UNIQUE ("artifact_id", "key"),
        CONSTRAINT "PK_config_i18n_entry_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "config_publish_record" (
        "id" SERIAL NOT NULL,
        "artifact_id" integer,
        "type" character varying(32) NOT NULL,
        "mode" character varying(16) NOT NULL,
        "repo_url" text,
        "branch" character varying(128),
        "host" character varying(255),
        "port" integer,
        "remote_dir" text,
        "file_paths" jsonb NOT NULL DEFAULT '[]',
        "changed" boolean NOT NULL DEFAULT false,
        "commit_hash" character varying(64),
        "status" character varying(16) NOT NULL,
        "error_message" text,
        "created_by" character varying(128),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_config_publish_record_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_config_artifact_scope" ON "config_artifact" ("product_id", "type", "env", "version")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_config_artifact_file_artifact" ON "config_artifact_file" ("artifact_id", "sort")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_config_i18n_entry_artifact" ON "config_i18n_entry" ("artifact_id", "key")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_config_publish_record_artifact" ON "config_publish_record" ("artifact_id", "created_at")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_config_publish_record_artifact"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_config_i18n_entry_artifact"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_config_artifact_file_artifact"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_config_artifact_scope"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "config_publish_record"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "config_i18n_entry"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "config_artifact_file"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "config_artifact"`);
  }
}
