import http, { unwrapApiData } from "@/api/http";
import type { WorkspaceTemplate } from "@/types/workspace";
import type { WorkspaceRow } from "@/types/dashboard";

export interface WorkspaceTemplateProjectInput {
  projectId: number;
  projectName: string;
  branch: string;
  refType?: "branch" | "tag";
}

export interface SaveWorkspaceTemplatePayload {
  id?: string;
  name?: string;
  description?: string;
  gitInstanceId?: number;
  projects?: WorkspaceTemplateProjectInput[];
  branchBinding?: string;
  favorite?: boolean;
}

interface WorkspaceBlueprintApi {
  id: number;
  name: string;
  description: string;
  gitInstanceId: number;
  updatedAt: string;
  projects: Array<{
    id: number;
    projectId: number;
    projectName: string;
    branch: string;
    refType?: "branch" | "tag";
    order: number;
  }>;
}

interface RuntimeWorkspaceApi {
  id: number;
  taskId: number;
  workspaceName: string;
  rootDir: string;
  currentBranch?: string | null;
  lastUsedAt: string | null;
  status: "created" | "active" | "archived" | "cleaned";
  isArchived?: boolean;
  favorite?: boolean;
}

function mapWorkspaceStatus(status: RuntimeWorkspaceApi["status"]): WorkspaceRow["status"] {
  if (status === "active") return "running";
  if (status === "created") return "idle";
  return "archived";
}

function toTemplate(item: WorkspaceBlueprintApi): WorkspaceTemplate {
  const projects = (item.projects ?? []).map((project) => ({
    id: String(project.id),
    projectId: project.projectId,
    projectName: project.projectName,
    branch: project.branch,
    refType: project.refType || "branch",
    order: project.order,
  }));

  return {
    id: String(item.id),
    name: item.name,
    description: item.description,
    projectCount: projects.length,
    branchBinding: projects[0]?.branch ?? "develop",
    favorite: false,
    lastUsedAt: item.updatedAt,
    gitInstanceId: item.gitInstanceId,
    projects,
  };
}

export async function getWorkspaceTemplates(): Promise<WorkspaceTemplate[]> {
  const { data } = await http.get<WorkspaceBlueprintApi[] | { code: number; message: string; data: WorkspaceBlueprintApi[] }>(
    "/workspace/blueprints",
  );
  return unwrapApiData(data).map(toTemplate);
}

export async function getWorkspaceTemplateDetail(id: string): Promise<WorkspaceTemplate> {
  const rows = await getWorkspaceTemplates();
  const row = rows.find((item) => item.id === id);
  if (!row) {
    throw new Error("模板不存在");
  }
  return row;
}

export async function saveWorkspaceTemplate(payload: SaveWorkspaceTemplatePayload): Promise<void> {
  debugger;
  if (payload.id) {
    const updateBody: Record<string, unknown> = {
      id: Number(payload.id),
      name: payload.name,
      description: payload.description,
    };
    debugger;
    if (payload.projects) {
      updateBody.projects = payload.projects.map((item, index) => ({
        projectId: item.projectId,
        projectName: item.projectName,
        branch: item.branch,
        refType: item.refType || "branch",
        order: index + 1,
      }));
    }

    await http.put("/workspace/blueprints", {
      ...updateBody,
    });
    return;
  }
  debugger;
  if (!payload.gitInstanceId) {
    throw new Error("缺少 gitInstanceId，无法创建模板");
  }

  if (!payload.projects?.length) {
    throw new Error("缺少项目选择，无法创建模板");
  }

  await http.post("/workspace/blueprints", {
    name: payload.name,
    description: payload.description,
    gitInstanceId: payload.gitInstanceId,
    projects: payload.projects.map((item, index) => ({
      projectId: item.projectId,
      projectName: item.projectName,
      branch: item.branch,
      refType: item.refType || "branch",
      order: index + 1,
    })),
  });
}

export async function deleteWorkspaceTemplate(id: string): Promise<void> {
  const blueprintId = Number(id);
  if (Number.isNaN(blueprintId) || blueprintId <= 0) {
    throw new Error("无效的模板 ID，无法删除");
  }

  await http.delete("/workspace/blueprints", {
    data: {
      id: blueprintId,
    },
  });
}

export async function getRuntimeWorkspaces(): Promise<WorkspaceRow[]> {
  const { data } = await http.get<RuntimeWorkspaceApi[] | { code: number; message: string; data: RuntimeWorkspaceApi[] }>(
    "/runtime/workspaces",
  );
  const rows = unwrapApiData(data);

  return rows.map((item) => ({
    id: String(item.id),
    taskId: String(item.taskId),
    workspaceName: item.workspaceName,
    rootDir: item.rootDir,
    currentBranch: item.currentBranch || "-",
    lastUsedAt: item.lastUsedAt || "-",
    status: mapWorkspaceStatus(item.status),
    isArchived: !!item.isArchived,
    favorite: !!item.favorite,
  }));
}
