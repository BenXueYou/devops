import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { MenuType } from "../menu-rules";

@Entity({ name: "config_menu" })
export class ConfigMenuEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "product_id", type: "integer", default: 1 })
  productId!: number;

  @Column({ name: "version_id", type: "integer", default: 1 })
  versionId!: number;

  @Column({ name: "parent_id", type: "integer", default: 0 })
  parentId!: number;

  @Column({ type: "varchar", length: 255 })
  title!: string;

  @Column({ type: "varchar", length: 32, default: "MENU" })
  type!: MenuType;

  @Column({ name: "app_id", type: "varchar", length: 128, default: "" })
  appId!: string;

  @Column({ name: "app_name", type: "varchar", length: 255, default: "" })
  appName!: string;

  @Column({ name: "stable_id", type: "varchar", length: 128, default: "" })
  stableId!: string;

  @Column({ type: "varchar", length: 512 })
  path!: string;

  @Column({ name: "permission_code", type: "varchar", length: 255, default: "" })
  permissionCode!: string;

  @Column({ type: "varchar", length: 255, default: "" })
  icon!: string;

  @Column({ type: "integer", default: 0 })
  sort!: number;

  @Column({ type: "boolean", default: true })
  enabled!: boolean;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
