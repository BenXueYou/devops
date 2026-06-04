import { MigrationInterface, QueryRunner } from "typeorm";

export class AddBlueprintProjectRefType20260519000900 implements MigrationInterface {
  name = "AddBlueprintProjectRefType20260519000900";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "workspace_blueprint_project" ADD "ref_type" character varying(32) NOT NULL DEFAULT 'branch'`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "workspace_blueprint_project" DROP COLUMN "ref_type"`);
  }
}
