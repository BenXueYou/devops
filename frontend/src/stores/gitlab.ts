import { defineStore } from "pinia";
import { getGitlabInstances, getGitlabProjects } from "@/api/gitlab";
import type { GitlabHealth, GitlabProject } from "@/types/gitlab";

interface GitlabState {
  instances: GitlabHealth[];
  projects: GitlabProject[];
}

export const useGitlabStore = defineStore("gitlab-v2", {
  state: (): GitlabState => ({
    instances: [],
    projects: [],
  }),
  actions: {
    async fetchInstances() {
      this.instances = await getGitlabInstances();
    },
    async fetchProjects() {
      this.projects = await getGitlabProjects();
    },
  },
});
