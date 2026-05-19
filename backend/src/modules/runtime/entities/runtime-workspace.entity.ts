import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { RuntimeWorkspaceLifecycleStatus } from "../state-machine/runtime-workspace-lifecycle-status.enum";

@Entity({ name: "runtime_workspace" })
export class RuntimeWorkspaceEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "task_id", type: "integer" })
  taskId!: number;

  @Column({ name: "workspace_name", type: "varchar", length: 255 })
  workspaceName!: string;

  @Column({ name: "root_dir", type: "varchar", length: 1024 })
  rootDir!: string;

  @Column({ name: "git_instance_id", type: "integer" })
  gitInstanceId!: number;

  @Column({ type: "boolean", default: false })
  favorite!: boolean;

  @Column({ type: "varchar", length: 32, default: RuntimeWorkspaceLifecycleStatus.Created })
  status!: RuntimeWorkspaceLifecycleStatus;

  @Column({ name: "current_branch", type: "varchar", length: 255, nullable: true })
  currentBranch!: string | null;

  @Column({ name: "last_sync_at", type: "timestamptz", nullable: true })
  lastSyncAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;

  @Column({ name: "last_used_at", type: "timestamptz", nullable: true })
  lastUsedAt!: Date | null;
}
