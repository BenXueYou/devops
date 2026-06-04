export interface WorkspaceBlueprintProject {
  id: number;
  blueprintId: number;
  projectId: number;
  projectName: string;
  branch: string;
  refType: "branch" | "tag";
  order: number;
}

export interface WorkspaceBlueprint {
  id: number;
  name: string;
  description: string;
  gitInstanceId: number;
  createdAt: string;
  updatedAt: string;
  projects: WorkspaceBlueprintProject[];
}

export interface WorkspaceBlueprintProjectInput {
  projectId: number;
  projectName: string;
  branch: string;
  refType?: "branch" | "tag";
  order: number;
}

export interface WorkspaceBlueprintCreateInput {
  name: string;
  description?: string;
  gitInstanceId: number;
  createdBy?: string | null;
  projects: WorkspaceBlueprintProjectInput[];
}

export interface WorkspaceBlueprintUpdateInput {
  name?: string;
  description?: string;
  gitInstanceId?: number;
  projects?: WorkspaceBlueprintProjectInput[];
}
