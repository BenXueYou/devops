import { MigrationInterface, QueryRunner } from "typeorm";

export class AddConfigMenuPermissionCode20260519001100 implements MigrationInterface {
  name = "AddConfigMenuPermissionCode20260519001100";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "config_menu" ADD COLUMN "permission_code" character varying(255) NOT NULL DEFAULT ''`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "config_menu" DROP COLUMN "permission_code"`);
  }
}
