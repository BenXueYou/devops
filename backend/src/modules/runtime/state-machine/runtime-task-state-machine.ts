import { BadRequestException, Injectable } from "@nestjs/common";
import { RuntimeTaskStatus } from "./runtime-task-status.enum";

@Injectable()
export class RuntimeTaskStateMachine {
  private readonly allowedTransitions: Record<RuntimeTaskStatus, RuntimeTaskStatus[]> = {
    [RuntimeTaskStatus.Pending]: [RuntimeTaskStatus.Validated, RuntimeTaskStatus.Failed, RuntimeTaskStatus.Cancelled],
    [RuntimeTaskStatus.Validated]: [RuntimeTaskStatus.Queued, RuntimeTaskStatus.Running, RuntimeTaskStatus.Failed, RuntimeTaskStatus.Cancelled],
    [RuntimeTaskStatus.Queued]: [RuntimeTaskStatus.Running, RuntimeTaskStatus.Cancelled, RuntimeTaskStatus.Failed],
    [RuntimeTaskStatus.Running]: [RuntimeTaskStatus.Success, RuntimeTaskStatus.Failed, RuntimeTaskStatus.Cancelled],
    [RuntimeTaskStatus.Success]: [RuntimeTaskStatus.Queued],
    [RuntimeTaskStatus.Failed]: [RuntimeTaskStatus.Queued],
    [RuntimeTaskStatus.Cancelled]: [RuntimeTaskStatus.Queued],
  };

  canTransition(from: RuntimeTaskStatus, to: RuntimeTaskStatus): boolean {
    return this.allowedTransitions[from]?.includes(to) || false;
  }

  assertTransition(from: RuntimeTaskStatus, to: RuntimeTaskStatus): void {
    if (!this.canTransition(from, to)) {
      throw new BadRequestException(`invalid task status transition: ${from} -> ${to}`);
    }
  }
}