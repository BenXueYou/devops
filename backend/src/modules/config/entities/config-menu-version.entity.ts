import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

export type MenuConfigVersionStatus = "draft" | "published" | "deprecated";

@Entity({ name: "config_menu_version" })
export class ConfigMenuVersionEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "product_id", type: "integer" })
  productId!: number;

  @Column({ type: "varchar", length: 64 })
  version!: string;

  @Column({ type: "varchar", length: 255 })
  name!: string;

  @Column({ type: "varchar", length: 32, default: "draft" })
  status!: MenuConfigVersionStatus;

  @Column({ name: "base_version_id", type: "integer", nullable: true })
  baseVersionId!: number | null;

  @Column({ name: "is_default", type: "boolean", default: false })
  isDefault!: boolean;

  @Column({ name: "published_at", type: "timestamptz", nullable: true })
  publishedAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
