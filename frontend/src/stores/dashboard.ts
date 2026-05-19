import { defineStore } from "pinia";
import {
  getDashboardSummary,
  getRecentWorkspaces,
  getRecentRuntimeTasks,
  getFavoriteBlueprints,
  getGitlabHealth,
} from "@/api/dashboard";
import type { DashboardSummary, WorkspaceRow, BlueprintFavorite } from "@/types/dashboard";
import type { RuntimeTask } from "@/types/runtime";
import type { GitlabHealth } from "@/types/gitlab";

interface DashboardState {
  summary: DashboardSummary | null;
  workspaces: WorkspaceRow[];
  tasks: RuntimeTask[];
  blueprints: BlueprintFavorite[];
  gitlabHealth: GitlabHealth[];
}

export const useDashboardStore = defineStore("dashboard", {
  state: (): DashboardState => ({
    summary: null,
    workspaces: [],
    tasks: [],
    blueprints: [],
    gitlabHealth: [],
  }),
  actions: {
    async refresh() {
      const [summary, workspaces, tasks, blueprints, gitlabHealth] = await Promise.all([
        getDashboardSummary(),
        getRecentWorkspaces(),
        getRecentRuntimeTasks(),
        getFavoriteBlueprints(),
        getGitlabHealth(),
      ]);
      this.summary = summary;
      this.workspaces = workspaces;
      this.tasks = tasks;
      this.blueprints = blueprints;
      this.gitlabHealth = gitlabHealth;
    },
  },
});
