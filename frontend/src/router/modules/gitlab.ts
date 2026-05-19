import type { RouteRecordRaw } from "vue-router";

export const gitlabRoutes: RouteRecordRaw[] = [
  {
    path: "gitlab/instances",
    name: "GitlabInstances",
    component: () => import("@/views/gitlab/instances.vue"),
    meta: { title: "实例管理" },
  },
  {
    path: "gitlab/projects",
    name: "GitlabProjects",
    component: () => import("@/views/gitlab/projects.vue"),
    meta: { title: "项目浏览" },
  },
];
