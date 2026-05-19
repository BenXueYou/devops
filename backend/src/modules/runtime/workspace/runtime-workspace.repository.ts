import { RuntimeWorkspaceLifecycleStatus } from "../state-machine/runtime-workspace-lifecycle-status.enum";
import { RuntimeWorkspace } from "../types/runtime-workspace.type";

export const RUNTIME_WORKSPACE_REPOSITORY = Symbol("RUNTIME_WORKSPACE_REPOSITORY");

export interface RuntimeWorkspaceRepository {
  create(input: {
    taskId: number;
    workspaceName: string;
    rootDir: string;
    gitInstanceId: number;
    status?: RuntimeWorkspaceLifecycleStatus;
    favorite?: boolean;
    currentBranch?: string | null;
    lastSyncAt?: Date | null;
    lastUsedAt?: Date | null;
  }): Promise<RuntimeWorkspace>;
  findAll(): Promise<RuntimeWorkspace[]>;
  findById(id: number): Promise<RuntimeWorkspace | null>;
  findByTaskId(taskId: number): Promise<RuntimeWorkspace | null>;
  updateStatus(id: number, status: RuntimeWorkspaceLifecycleStatus): Promise<RuntimeWorkspace | null>;
  updateFavorite(id: number, favorite: boolean): Promise<RuntimeWorkspace | null>;
  touchLastUsed(id: number): Promise<RuntimeWorkspace | null>;
  updateSyncResult(id: number, currentBranch: string, syncedAt: Date): Promise<RuntimeWorkspace | null>;
}
