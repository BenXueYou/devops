import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

export type ConfigArtifactType = "NGINX" | "I18N";
export type ConfigArtifactStatus = "draft" | "published" | "deprecated";

@Entity({ name: "config_artifact" })
export class ConfigArtifactEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "product_id", type: "integer" })
  productId!: number;

  @Column({ type: "varchar", length: 32 })
  type!: ConfigArtifactType;

  @Column({ type: "varchar", length: 32 })
  env!: string;

  @Column({ type: "varchar", length: 64 })
  version!: string;

  @Column({ type: "varchar", length: 255 })
  name!: string;

  @Column({ type: "varchar", length: 32, default: "draft" })
  status!: ConfigArtifactStatus;

  @Column({ type: "text", default: "" })
  description!: string;

  @Column({ name: "default_locale", type: "varchar", length: 32, nullable: true })
  defaultLocale!: string | null;

  @Column({ name: "output_format", type: "varchar", length: 32, default: "flat" })
  outputFormat!: "flat" | "nested";

  @Column({ name: "published_at", type: "timestamptz", nullable: true })
  publishedAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
