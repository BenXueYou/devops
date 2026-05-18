import { defineStore } from "pinia";

export const useGitlabStore = defineStore("gitlab", {
  state: () => ({
    projects: [] as unknown[],
    branches: [] as unknown[],
  }),
});
