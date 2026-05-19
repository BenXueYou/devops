import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

@Entity({ name: "git_instance" })
export class GitInstanceEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 255 })
  name!: string;

  @Column({ type: "varchar", length: 512 })
  url!: string;

  @Column({ name: "token_encrypted", type: "text" })
  tokenEncrypted!: string;

  @Column({ type: "varchar", length: 50, default: "gitlab" })
  type!: string;

  @Column({ type: "varchar", length: 50, default: "active" })
  status!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}