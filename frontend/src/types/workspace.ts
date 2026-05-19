export interface WorkspaceTemplateProject {
  id: string;
  projectId: number;
  projectName: string;
  branch: string;
  order: number;
}

export interface WorkspaceTemplate {
  id: string;
  name: string;
  description: string;
  projectCount: number;
  branchBinding: string;
  favorite: boolean;
  lastUsedAt: string;
  gitInstanceId?: number;
  projects: WorkspaceTemplateProject[];
}
