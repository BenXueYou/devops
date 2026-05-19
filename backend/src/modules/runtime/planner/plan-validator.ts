import { BadRequestException, Injectable } from "@nestjs/common";
import { RuntimePlan } from "../types/runtime-plan.type";

@Injectable()
export class PlanValidator {
  validate(plan: RuntimePlan): RuntimePlan {
    if (!plan.workspaceName.trim()) {
      throw new BadRequestException("workspaceName is required");
    }

    if (!plan.workspaceSlug?.trim()) {
      throw new BadRequestException("workspaceSlug is required");
    }

    if (!/^[a-z0-9._-]+$/.test(plan.workspaceSlug)) {
      throw new BadRequestException("workspaceSlug format is invalid");
    }

    if (!plan.rootDir.trim()) {
      throw new BadRequestException("rootDir is required");
    }

    const targetDirSet = new Set<string>();
    for (const action of plan.actions) {
      if (targetDirSet.has(action.targetDir)) {
        throw new BadRequestException(`duplicate targetDir detected: ${action.targetDir}`);
      }
      targetDirSet.add(action.targetDir);
    }

    return plan;
  }
}