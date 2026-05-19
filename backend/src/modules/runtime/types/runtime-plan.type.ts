export interface RuntimePlanAction {
  type: "clone";
  projectId: number;
  projectName: string;
  branch: string;
  targetDir: string;
}

export interface RuntimePlan {
  workspaceName: string;
  workspaceSlug: string;
  rootDir: string;
  actions: RuntimePlanAction[];
}