import type { RouteRecordRaw } from "vue-router";

export const configRoutes: RouteRecordRaw[] = [
  {
    path: "config/menu",
    name: "ConfigMenu",
    component: () => import("@/views/config/menu.vue"),
    meta: { title: "菜单配置" },
  },
];
