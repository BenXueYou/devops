import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

export type ConfigPublishMode = "git" | "scp";
export type ConfigPublishStatus = "success" | "failed";

@Entity({ name: "config_publish_record" })
export class ConfigPublishRecordEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "artifact_id", type: "integer", nullable: true })
  artifactId!: number | null;

  @Column({ type: "varchar", length: 32 })
  type!: "NGINX" | "I18N" | "MENU";

  @Column({ type: "varchar", length: 16 })
  mode!: ConfigPublishMode;

  @Column({ name: "repo_url", type: "text", nullable: true })
  repoUrl!: string | null;

  @Column({ type: "varchar", length: 128, nullable: true })
  branch!: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  host!: string | null;

  @Column({ type: "integer", nullable: true })
  port!: number | null;

  @Column({ name: "remote_dir", type: "text", nullable: true })
  remoteDir!: string | null;

  @Column({ name: "file_paths", type: "jsonb", default: [] })
  filePaths!: string[];

  @Column({ type: "boolean", default: false })
  changed!: boolean;

  @Column({ name: "commit_hash", type: "varchar", length: 64, nullable: true })
  commitHash!: string | null;

  @Column({ type: "varchar", length: 16 })
  status!: ConfigPublishStatus;

  @Column({ name: "error_message", type: "text", nullable: true })
  errorMessage!: string | null;

  @Column({ name: "created_by", type: "varchar", length: 128, nullable: true })
  createdBy!: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
