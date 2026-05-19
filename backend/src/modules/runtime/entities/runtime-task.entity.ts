import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";
import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";
import { RuntimeTaskStatus } from "../state-machine/runtime-task-status.enum";
import { RuntimeWorkspaceStatus } from "../state-machine/runtime-workspace-status.enum";

@Entity({ name: "runtime_task" })
export class RuntimeTaskEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "blueprint_id", type: "integer" })
  blueprintId!: number;

  @Column({ type: "varchar", length: 32 })
  status!: RuntimeTaskStatus;

  @Column({ name: "workspace_name", type: "varchar", length: 255 })
  workspaceName!: string;

  @Column({ name: "plan_json", type: "jsonb" })
  planJson!: Record<string, unknown>;

  @Column({ name: "validation_json", type: "jsonb" })
  validationJson!: Record<string, unknown>;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @Column({ name: "started_at", type: "timestamptz", nullable: true })
  startedAt!: Date | null;

  @Column({ name: "finished_at", type: "timestamptz", nullable: true })
  finishedAt!: Date | null;

  @Column({ name: "error_message", type: "text", nullable: true })
  errorMessage!: string | null;

  @Column({ type: "varchar", length: 50, default: RuntimeTaskProgress.Queued })
  progress!: RuntimeTaskProgress;

  @Column({ name: "progress_message", type: "text", nullable: true })
  progressMessage!: string | null;

  @Column({ name: "workspace_status", type: "varchar", length: 32, default: RuntimeWorkspaceStatus.Created })
  workspaceStatus!: RuntimeWorkspaceStatus;
}