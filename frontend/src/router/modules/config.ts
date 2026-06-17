import type { RouteRecordRaw } from "vue-router";

export const configRoutes: RouteRecordRaw[] = [
  {
    path: "config/menu",
    name: "ConfigMenu",
    component: () => import("@/views/config/menu.vue"),
    meta: { title: "菜单配置" },
  },
  {
    path: "config/nginx",
    name: "ConfigNginx",
    component: () => import("@/views/config/nginx.vue"),
    meta: { title: "Nginx 配置" },
  },
  {
    path: "config/i18n",
    name: "ConfigI18n",
    component: () => import("@/views/config/i18n.vue"),
    meta: { title: "多语言配置" },
  },
];
