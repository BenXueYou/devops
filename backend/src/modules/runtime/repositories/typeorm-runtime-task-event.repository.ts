import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { RuntimeTaskEventEntity } from "../entities/runtime-task-event.entity";
import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";
import { RuntimeTaskEvent, RuntimeTaskEventType } from "../types/runtime-task-event.type";
import { RuntimeTaskEventRepository } from "./runtime-task-event.repository";

export class TypeOrmRuntimeTaskEventRepository implements RuntimeTaskEventRepository {
  constructor(
    @InjectRepository(RuntimeTaskEventEntity)
    private readonly repository: Repository<RuntimeTaskEventEntity>,
  ) {}

  async create(input: {
    taskId: number;
    eventType: RuntimeTaskEventType;
    progress?: RuntimeTaskProgress;
    message: string;
    payloadJson?: Record<string, unknown>;
  }): Promise<RuntimeTaskEvent> {
    const entity = this.repository.create({
      taskId: input.taskId,
      eventType: input.eventType,
      progress: input.progress ?? null,
      message: input.message,
      payloadJson: input.payloadJson || {},
    });

    const saved = await this.repository.save(entity);
    return this.toModel(saved);
  }

  async findByTaskId(taskId: number): Promise<RuntimeTaskEvent[]> {
    const events = await this.repository.find({
      where: { taskId },
      order: { id: "ASC" },
    });

    return events.map((event) => this.toModel(event));
  }

  private toModel(entity: RuntimeTaskEventEntity): RuntimeTaskEvent {
    return {
      id: entity.id,
      taskId: entity.taskId,
      eventType: entity.eventType as RuntimeTaskEventType,
      progress: entity.progress,
      message: entity.message,
      payloadJson: entity.payloadJson,
      createdAt: entity.createdAt.toISOString(),
    };
  }
}