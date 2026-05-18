import { defineStore } from "pinia";

export const useUserStore = defineStore("user", {
  state: () => ({
    token: localStorage.getItem("token") || "",
    userInfo: {} as { username?: string; role?: string; userId?: number; authSource?: "local" | "gitlab" },
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.token),
  },
  actions: {
    setAuth(
      token: string,
      userInfo: { username?: string; role?: string; userId?: number; authSource?: "local" | "gitlab" },
    ) {
      this.token = token;
      this.userInfo = userInfo;
      localStorage.setItem("token", token);
      localStorage.setItem("userInfo", JSON.stringify(userInfo));
    },
    initAuth() {
      const savedToken = localStorage.getItem("token") || "";
      const savedUserInfo = localStorage.getItem("userInfo");
      this.token = savedToken;
      this.userInfo = savedUserInfo ? JSON.parse(savedUserInfo) : {};
    },
    clearAuth() {
      this.token = "";
      this.userInfo = {};
      localStorage.removeItem("token");
      localStorage.removeItem("userInfo");
    },
  },
});
