import { Injectable } from "@nestjs/common";
import { RuntimePlan } from "../types/runtime-plan.type";
import { TargetDirBuilder } from "./target-dir-builder";

interface PlanProject {
  projectId: number;
  projectName: string;
  branch: string;
  refType?: "branch" | "tag";
  order: number;
}

interface BuildPlanInput {
  workspaceName: string;
  taskId: number;
  projects: PlanProject[];
}

@Injectable()
export class WorkspacePlanner {
  constructor(private readonly targetDirBuilder: TargetDirBuilder) {}

  build(input: BuildPlanInput): RuntimePlan {
    const workspaceSlug = this.targetDirBuilder.buildWorkspaceSlug(input.workspaceName);
    const rootDir = this.targetDirBuilder.buildTaskRoot(input.taskId, workspaceSlug);
    const sortedProjects = input.projects.slice().sort((left, right) => left.order - right.order);

    return {
      workspaceName: input.workspaceName,
      workspaceSlug,
      rootDir,
      actions: sortedProjects.map((project) => ({
        type: "clone",
        projectId: project.projectId,
        projectName: project.projectName,
        branch: project.branch,
        refType: project.refType || "branch",
        targetDir: this.targetDirBuilder.build(project.projectName),
      })),
    };
  }
}
