import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { WorkspaceBlueprintEntity } from "./workspace-blueprint.entity";

@Entity({ name: "workspace_blueprint_project" })
export class WorkspaceBlueprintProjectEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "blueprint_id", type: "integer" })
  blueprintId!: number;

  @Column({ name: "project_id", type: "integer" })
  projectId!: number;

  @Column({ name: "project_name", type: "varchar", length: 255 })
  projectName!: string;

  @Column({ type: "varchar", length: 255 })
  branch!: string;

  @Column({ name: "ref_type", type: "varchar", length: 32, default: "branch" })
  refType!: "branch" | "tag";

  @Column({ name: "sort", type: "integer" })
  sort!: number;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @ManyToOne(() => WorkspaceBlueprintEntity, (blueprint) => blueprint.projects, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "blueprint_id" })
  blueprint!: WorkspaceBlueprintEntity;
}
