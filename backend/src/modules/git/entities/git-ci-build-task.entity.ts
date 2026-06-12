import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { GitCiBuildProjectEntity } from "./git-ci-build-project.entity";

@Entity({ name: "git_ci_build_task" })
export class GitCiBuildTaskEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "git_instance_id", type: "integer" })
  gitInstanceId!: number;

  @Column({ name: "product_name", type: "varchar", length: 255 })
  productName!: string;

  @Column({ name: "task_name", type: "varchar", length: 255, default: "" })
  taskName!: string;

  @Column({ name: "product_version", type: "varchar", length: 128, default: "" })
  productVersion!: string;

  @Column({ type: "text", default: "" })
  description!: string;

  @Column({ type: "varchar", length: 32, default: "pending" })
  status!: string;

  @Column({ name: "triggered_by", type: "varchar", length: 255, nullable: true })
  triggeredBy!: string | null;

  @Column({ name: "error_message", type: "text", nullable: true })
  errorMessage!: string | null;

  @Column({ name: "started_at", type: "timestamptz", nullable: true })
  startedAt!: Date | null;

  @Column({ name: "finished_at", type: "timestamptz", nullable: true })
  finishedAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;

  @OneToMany(() => GitCiBuildProjectEntity, (project) => project.task)
  projects!: GitCiBuildProjectEntity[];
}
