import { Injectable } from "@nestjs/common";
import { GitProviderFactory } from "../../git/services/git-provider.factory";
import { GitInstanceService } from "../../git/services/git-instance.service";
import { RuntimePlan } from "../types/runtime-plan.type";
import { ValidationIssue } from "../types/validation-result.type";

@Injectable()
export class ProjectAccessValidator {
  constructor(
    private readonly gitInstanceService: GitInstanceService,
    private readonly providerFactory: GitProviderFactory,
  ) {}

  async validate(plan: RuntimePlan, gitInstanceId: number): Promise<ValidationIssue[]> {
    const issues: ValidationIssue[] = [];
    const instance = await this.gitInstanceService.getById(gitInstanceId);
    const provider = this.providerFactory.create(instance);

    for (const action of plan.actions) {
      try {
        await provider.getBranches({
          projectId: action.projectId,
          page: 1,
          pageSize: 1,
        });
      } catch {
        issues.push({
          level: "ERROR",
          code: "project_access_denied",
          message: `token cannot access project ${action.projectName}`,
          meta: { projectId: action.projectId },
        });
      }
    }

    return issues;
  }
}