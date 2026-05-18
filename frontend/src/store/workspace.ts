import { defineStore } from "pinia";

export const useWorkspaceStore = defineStore("workspace", {
  state: () => ({
    workspaceList: [] as unknown[],
  }),
});
