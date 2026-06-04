export interface RuntimePlanAction {
  type: "clone";
  projectId: number;
  projectName: string;
  branch: string;
  refType?: "branch" | "tag";
  targetDir: string;
}

export interface RuntimePlan {
  workspaceName: string;
  workspaceSlug: string;
  rootDir: string;
  actions: RuntimePlanAction[];
}
