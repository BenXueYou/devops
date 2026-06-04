import { Injectable } from "@nestjs/common";
import { GitProviderFactory } from "../../git/services/git-provider.factory";
import { GitInstanceService } from "../../git/services/git-instance.service";
import { RuntimePlan } from "../types/runtime-plan.type";
import { ValidationIssue } from "../types/validation-result.type";

@Injectable()
export class BranchValidator {
  constructor(
    private readonly gitInstanceService: GitInstanceService,
    private readonly providerFactory: GitProviderFactory,
  ) {}

  async validate(plan: RuntimePlan, gitInstanceId: number): Promise<ValidationIssue[]> {
    const issues: ValidationIssue[] = [];
    const instance = await this.gitInstanceService.getById(gitInstanceId);
    const provider = this.providerFactory.create(instance);

    for (const action of plan.actions) {
      const refType = action.refType || "branch";
      if (!action.branch?.trim()) {
        issues.push({
          level: "ERROR",
          code: `${refType}_empty`,
          message: `${refType} is empty for project ${action.projectName}`,
          meta: { projectId: action.projectId, projectName: action.projectName },
        });
        continue;
      }

      try {
        const query = {
          projectId: action.projectId,
          keyword: action.branch,
          page: 1,
          pageSize: 100,
        };
        const result = refType === "tag" ? await provider.getTags(query) : await provider.getBranches(query);
        const exists = result.items.some((item) => item.name === action.branch);
        if (!exists) {
          issues.push({
            level: "ERROR",
            code: `${refType}_not_found`,
            message: `${refType} ${action.branch} not found in project ${action.projectName}`,
            meta: { projectId: action.projectId, refType, branch: action.branch },
          });
        }
      } catch {
        issues.push({
          level: "WARNING",
          code: `${refType}_validation_unavailable`,
          message: `${refType} validation unavailable for project ${action.projectName}`,
          meta: { projectId: action.projectId, refType },
        });
      }
    }

    return issues;
  }
}
