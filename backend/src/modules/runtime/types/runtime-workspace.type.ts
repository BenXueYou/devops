import { RuntimeWorkspaceLifecycleStatus } from "../state-machine/runtime-workspace-lifecycle-status.enum";

export interface RuntimeWorkspace {
  id: number;
  taskId: number;
  workspaceName: string;
  rootDir: string;
  gitInstanceId: number;
  favorite: boolean;
  status: RuntimeWorkspaceLifecycleStatus;
  currentBranch: string | null;
  lastSyncAt: string | null;
  createdAt: string;
  updatedAt: string;
  lastUsedAt: string | null;
  isArchived?: boolean;
  archivedFileName?: string | null;
}
