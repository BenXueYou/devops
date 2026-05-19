import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";
import { RuntimeTaskEntity } from "./runtime-task.entity";

@Entity({ name: "runtime_task_log" })
export class RuntimeTaskLogEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "task_id", type: "integer" })
  taskId!: number;

  @Column({ type: "varchar", length: 16 })
  level!: string;

  @Column({ type: "text" })
  message!: string;

  @Column({ type: "varchar", length: 50, nullable: true })
  progress!: RuntimeTaskProgress | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @ManyToOne(() => RuntimeTaskEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "task_id" })
  task!: RuntimeTaskEntity;
}