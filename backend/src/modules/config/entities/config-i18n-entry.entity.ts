import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

@Entity({ name: "config_i18n_entry" })
export class ConfigI18nEntryEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "artifact_id", type: "integer" })
  artifactId!: number;

  @Column({ type: "varchar", length: 255 })
  key!: string;

  @Column({ type: "varchar", length: 128, default: "" })
  namespace!: string;

  @Column({ type: "varchar", length: 128, default: "" })
  module!: string;

  @Column({ type: "text", default: "" })
  description!: string;

  @Column({ type: "boolean", default: true })
  enabled!: boolean;

  @Column({ type: "jsonb", default: {} })
  values!: Record<string, string>;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
