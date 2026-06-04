import { defineStore } from "pinia";
import {
  deleteWorkspaceTemplate,
  getWorkspaceTemplates,
  getWorkspaceTemplateDetail,
  getRuntimeWorkspaces,
  saveWorkspaceTemplate,
  type SaveWorkspaceTemplatePayload,
} from "@/api/workspace";
import {
  archiveRuntimeWorkspace,
  cleanupRuntimeWorkspaceTask,
  downloadRuntimeWorkspacePackage,
  favoriteRuntimeWorkspace,
  openRuntimeWorkspace,
  openRuntimeWorkspaceTerminal,
  pushRuntimeWorkspace,
  syncRuntimeWorkspace,
} from "@/api/runtime";
import type { WorkspaceTemplate } from "@/types/workspace";
import type { WorkspaceRow } from "@/types/dashboard";

interface WorkspaceState {
  templates: WorkspaceTemplate[];
  currentTemplate: WorkspaceTemplate | null;
  runtimeWorkspaces: WorkspaceRow[];
}

export const useWorkspaceStore = defineStore("workspace-v2", {
  state: (): WorkspaceState => ({
    templates: [],
    currentTemplate: null,
    runtimeWorkspaces: [],
  }),
  actions: {
    async fetchTemplates() {
      this.templates = await getWorkspaceTemplates();
    },
    async fetchTemplateDetail(id: string) {
      this.currentTemplate = await getWorkspaceTemplateDetail(id);
    },
    async submitTemplate(payload: SaveWorkspaceTemplatePayload) {
      debugger;
      await saveWorkspaceTemplate(payload);
      await this.fetchTemplates();
    },
    async removeTemplate(id: string) {
      await deleteWorkspaceTemplate(id);
      await this.fetchTemplates();
    },
    async fetchRuntimeWorkspaces() {
      this.runtimeWorkspaces = await getRuntimeWorkspaces();
    },
    async toggleWorkspaceFavorite(id: string, favorite: boolean) {
      await favoriteRuntimeWorkspace(id, favorite);
      await this.fetchRuntimeWorkspaces();
    },
    async syncWorkspace(id: string) {
      await syncRuntimeWorkspace(id);
      await this.fetchRuntimeWorkspaces();
    },
    async openWorkspace(id: string) {
      await openRuntimeWorkspace(id);
      await this.fetchRuntimeWorkspaces();
    },
    async openWorkspaceTerminal(id: string) {
      await openRuntimeWorkspaceTerminal(id);
      await this.fetchRuntimeWorkspaces();
    },
    async archiveWorkspace(id: string) {
      await archiveRuntimeWorkspace(id);
      await this.fetchRuntimeWorkspaces();
    },
    async cleanupWorkspace(taskId: string) {
      await cleanupRuntimeWorkspaceTask(taskId);
      await this.fetchRuntimeWorkspaces();
    },
    async pushWorkspace(
      id: string,
      payload?: { projectName?: string; projectPath?: string; branch?: string; namespaceId?: number },
    ) {
      const result = await pushRuntimeWorkspace(id, payload);
      await this.fetchRuntimeWorkspaces();
      return result;
    },
    async downloadWorkspacePackage(id: string) {
      return downloadRuntimeWorkspacePackage(id);
    },
  },
});
