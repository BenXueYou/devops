export interface ProjectRow {
  id: number;
  name: string;
  namespace: string;
  pathWithNamespace: string;
  defaultBranch: string;
}

export interface CiBuildFormState {
  taskName: string;
  version: string;
  description: string;
  namespaces: string[];
  projectIds: number[];
}
