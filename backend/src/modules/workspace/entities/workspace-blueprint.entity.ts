import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { WorkspaceBlueprintProjectEntity } from "./workspace-blueprint-project.entity";

@Entity({ name: "workspace_blueprint" })
export class WorkspaceBlueprintEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 255 })
  name!: string;

  @Column({ type: "text", default: "" })
  description!: string;

  @Column({ name: "git_instance_id", type: "integer" })
  gitInstanceId!: number;

  @Column({ name: "created_by", type: "varchar", length: 255, nullable: true })
  createdBy!: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;

  @OneToMany(() => WorkspaceBlueprintProjectEntity, (project) => project.blueprint, {
    cascade: false,
  })
  projects!: WorkspaceBlueprintProjectEntity[];
}