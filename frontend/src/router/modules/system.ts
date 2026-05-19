import type { RouteRecordRaw } from "vue-router";

export const systemRoutes: RouteRecordRaw[] = [
  {
    path: "system/settings",
    name: "SystemSettings",
    component: () => import("@/views/system/settings.vue"),
    meta: { title: "系统设置" },
  },
];
