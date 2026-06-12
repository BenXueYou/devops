import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { GitCiBuildTaskEntity } from "./git-ci-build-task.entity";

@Entity({ name: "git_ci_build_project" })
export class GitCiBuildProjectEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "task_id", type: "integer" })
  taskId!: number;

  @Column({ name: "project_id", type: "integer" })
  projectId!: number;

  @Column({ name: "project_name", type: "varchar", length: 255 })
  projectName!: string;

  @Column({ name: "path_with_namespace", type: "varchar", length: 512, default: "" })
  pathWithNamespace!: string;

  @Column({ name: "ref_name", type: "varchar", length: 255 })
  refName!: string;

  @Column({ name: "pipeline_id", type: "integer", nullable: true })
  pipelineId!: number | null;

  @Column({ type: "varchar", length: 32, default: "pending" })
  status!: string;

  @Column({ name: "web_url", type: "varchar", length: 1024, nullable: true })
  webUrl!: string | null;

  @Column({ name: "error_message", type: "text", nullable: true })
  errorMessage!: string | null;

  @Column({ name: "triggered_at", type: "timestamptz", nullable: true })
  triggeredAt!: Date | null;

  @Column({ name: "finished_at", type: "timestamptz", nullable: true })
  finishedAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;

  @ManyToOne(() => GitCiBuildTaskEntity, (task) => task.projects, { onDelete: "CASCADE" })
  @JoinColumn({ name: "task_id" })
  task!: GitCiBuildTaskEntity;
}
