import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

@Entity({ name: "config_menu" })
export class ConfigMenuEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "parent_id", type: "integer", default: 0 })
  parentId!: number;

  @Column({ type: "varchar", length: 255 })
  title!: string;

  @Column({ type: "varchar", length: 512 })
  path!: string;

  @Column({ type: "varchar", length: 255, default: "" })
  icon!: string;

  @Column({ type: "integer", default: 0 })
  sort!: number;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
