import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

@Entity({ name: "config_artifact_file" })
export class ConfigArtifactFileEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "artifact_id", type: "integer" })
  artifactId!: number;

  @Column({ name: "file_path", type: "varchar", length: 512 })
  filePath!: string;

  @Column({ name: "file_name", type: "varchar", length: 255 })
  fileName!: string;

  @Column({ name: "content_type", type: "varchar", length: 128 })
  contentType!: string;

  @Column({ type: "text" })
  content!: string;

  @Column({ name: "content_hash", type: "varchar", length: 64 })
  contentHash!: string;

  @Column({ type: "integer", default: 0 })
  sort!: number;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
