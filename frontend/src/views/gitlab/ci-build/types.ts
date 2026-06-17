export interface ProjectRow {
  id: number;
  name: string;
  namespaceId: number;
  namespace: string;
  pathWithNamespace: string;
  defaultBranch: string;
}

export interface NamespaceOption {
  id: number;
  name: string;
  fullPath: string;
}

export interface CiBuildFormState {
  taskName: string;
  version: string;
  description: string;
  namespaceIds: number[];
  projectIds: number[];
}
