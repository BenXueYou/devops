import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { RuntimeTaskLogEntity } from "../entities/runtime-task-log.entity";
import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";
import { RuntimeTaskLog } from "../types/runtime-task-log.type";
import { RuntimeTaskLogRepository } from "./runtime-task-log.repository";

export class TypeOrmRuntimeTaskLogRepository implements RuntimeTaskLogRepository {
  constructor(
    @InjectRepository(RuntimeTaskLogEntity)
    private readonly repository: Repository<RuntimeTaskLogEntity>,
  ) {}

  async create(input: {
    taskId: number;
    level: "INFO" | "WARN" | "ERROR";
    progress?: RuntimeTaskProgress;
    message: string;
  }): Promise<RuntimeTaskLog> {
    const saved = await this.repository.save(
      this.repository.create({
        taskId: input.taskId,
        level: input.level,
        progress: input.progress ?? null,
        message: input.message,
      }),
    );

    return {
      id: saved.id,
      taskId: saved.taskId,
      level: saved.level as "INFO" | "WARN" | "ERROR",
      progress: saved.progress,
      message: saved.message,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  async findByTaskId(taskId: number): Promise<RuntimeTaskLog[]> {
    const logs = await this.repository.find({
      where: { taskId },
      order: { id: "ASC" },
    });

    return logs.map((log) => ({
      id: log.id,
      taskId: log.taskId,
      level: log.level as "INFO" | "WARN" | "ERROR",
      progress: log.progress,
      message: log.message,
      createdAt: log.createdAt.toISOString(),
    }));
  }
}