import { MigrationInterface, QueryRunner } from "typeorm";

export class InitPersistence20260518000100 implements MigrationInterface {
  name = "InitPersistence20260518000100";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "git_instance" (
        "id" SERIAL NOT NULL,
        "name" character varying(255) NOT NULL,
        "url" character varying(512) NOT NULL,
        "token_encrypted" text NOT NULL,
        "type" character varying(50) NOT NULL DEFAULT 'gitlab',
        "status" character varying(50) NOT NULL DEFAULT 'active',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_git_instance_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "workspace_blueprint" (
        "id" SERIAL NOT NULL,
        "name" character varying(255) NOT NULL,
        "description" text NOT NULL DEFAULT '',
        "git_instance_id" integer NOT NULL,
        "created_by" character varying(255),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_workspace_blueprint_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "workspace_blueprint_project" (
        "id" SERIAL NOT NULL,
        "blueprint_id" integer NOT NULL,
        "project_id" integer NOT NULL,
        "project_name" character varying(255) NOT NULL,
        "branch" character varying(255) NOT NULL,
        "sort" integer NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_workspace_blueprint_project_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(
      `CREATE INDEX "IDX_workspace_blueprint_git_instance_id" ON "workspace_blueprint" ("git_instance_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_workspace_blueprint_project_blueprint_id" ON "workspace_blueprint_project" ("blueprint_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_workspace_blueprint_project_blueprint_sort" ON "workspace_blueprint_project" ("blueprint_id", "sort")`,
    );
    await queryRunner.query(`
      ALTER TABLE "workspace_blueprint"
      ADD CONSTRAINT "FK_workspace_blueprint_git_instance_id"
      FOREIGN KEY ("git_instance_id") REFERENCES "git_instance"("id")
      ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "workspace_blueprint_project"
      ADD CONSTRAINT "FK_workspace_blueprint_project_blueprint_id"
      FOREIGN KEY ("blueprint_id") REFERENCES "workspace_blueprint"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "workspace_blueprint_project" DROP CONSTRAINT "FK_workspace_blueprint_project_blueprint_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workspace_blueprint" DROP CONSTRAINT "FK_workspace_blueprint_git_instance_id"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_workspace_blueprint_project_blueprint_sort"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_workspace_blueprint_project_blueprint_id"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_workspace_blueprint_git_instance_id"`);
    await queryRunner.query(`DROP TABLE "workspace_blueprint_project"`);
    await queryRunner.query(`DROP TABLE "workspace_blueprint"`);
    await queryRunner.query(`DROP TABLE "git_instance"`);
  }
}