import { MigrationInterface, QueryRunner } from "typeorm";

export class AddConfigMenuTypeEnabled20260519001000 implements MigrationInterface {
  name = "AddConfigMenuTypeEnabled20260519001000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "config_menu" ADD COLUMN "type" character varying(32) NOT NULL DEFAULT 'menu'`);
    await queryRunner.query(`ALTER TABLE "config_menu" ADD COLUMN "enabled" boolean NOT NULL DEFAULT true`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "config_menu" DROP COLUMN "enabled"`);
    await queryRunner.query(`ALTER TABLE "config_menu" DROP COLUMN "type"`);
  }
}
