import fs from "node:fs";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { RuntimePlan } from "../types/runtime-plan.type";
import { ValidationIssue } from "../types/validation-result.type";

@Injectable()
export class DirectoryValidator {
  validate(plan: RuntimePlan): ValidationIssue[] {
    const errors: ValidationIssue[] = [];

    for (const action of plan.actions) {
      const absoluteTarget = path.resolve(plan.rootDir, action.targetDir);
      if (fs.existsSync(absoluteTarget)) {
        errors.push({
          level: "ERROR",
          code: "directory_exists",
          message: `target directory already exists: ${absoluteTarget}`,
          meta: {
            status: "conflict",
            reason: "directory_exists",
            targetDir: absoluteTarget,
            projectId: action.projectId,
          },
        });
      }
    }

    return errors;
  }
}