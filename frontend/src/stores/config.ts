import { defineStore } from "pinia";
import { getConfigMenus } from "@/api/config";
import type { ConfigMenuItem } from "@/types/config";

interface ConfigState {
  menus: ConfigMenuItem[];
}

export const useConfigStore = defineStore("config-v2", {
  state: (): ConfigState => ({
    menus: [],
  }),
  actions: {
    async fetchMenus() {
      this.menus = await getConfigMenus();
    },
  },
});
