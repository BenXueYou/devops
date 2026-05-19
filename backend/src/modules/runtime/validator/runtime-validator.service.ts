import { Injectable } from "@nestjs/common";
import { RuntimePlan } from "../types/runtime-plan.type";
import { RuntimeValidationResult, ValidationIssue } from "../types/validation-result.type";
import { BranchValidator } from "./branch-validator";
import { DirectoryValidator } from "./directory-validator";
import { ProjectAccessValidator } from "./project-access-validator";
import { WorkspaceNameValidator } from "./workspace-name-validator";

@Injectable()
export class RuntimeValidatorService {
  constructor(
    private readonly directoryValidator: DirectoryValidator,
    private readonly branchValidator: BranchValidator,
    private readonly projectAccessValidator: ProjectAccessValidator,
    private readonly workspaceNameValidator: WorkspaceNameValidator,
  ) {}

  async validate(input: {
    plan: RuntimePlan;
    gitInstanceId: number;
    hasGitInstance: boolean;
    hasProjects: boolean;
  }): Promise<RuntimeValidationResult> {
    const issues: ValidationIssue[] = [];

    issues.push(...this.workspaceNameValidator.validate(input.plan.workspaceName));

    if (!input.hasGitInstance) {
      issues.push({
        level: "ERROR",
        code: "git_instance_not_found",
        message: "git instance not found",
      });
      return this.toResult(issues);
    }

    if (!input.hasProjects) {
      issues.push({
        level: "ERROR",
        code: "blueprint_projects_empty",
        message: "blueprint has no projects",
      });
      return this.toResult(issues);
    }

    issues.push(...this.directoryValidator.validate(input.plan));
    issues.push(...(await this.projectAccessValidator.validate(input.plan, input.gitInstanceId)));
    issues.push(...(await this.branchValidator.validate(input.plan, input.gitInstanceId)));

    issues.push({
      level: "INFO",
      code: "dry_run_summary",
      message: `will prepare ${input.plan.actions.length} clone actions in dry-run mode`,
      meta: {
        actions: input.plan.actions.length,
        rootDir: input.plan.rootDir,
        workspaceSlug: input.plan.workspaceSlug,
      },
    });

    return this.toResult(issues);
  }

  private toResult(issues: ValidationIssue[]): RuntimeValidationResult {
    const errors = issues.filter((item) => item.level === "ERROR");
    const warnings = issues.filter((item) => item.level === "WARNING");
    const infos = issues.filter((item) => item.level === "INFO");

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      infos,
    };
  }
}