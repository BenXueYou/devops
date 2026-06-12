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
  {
    path: "gitlab/ci",
    name: "GitlabCiBuild",
    component: () => import("@/views/gitlab/ci-build.vue"),
    meta: { title: "CI/CD 打包" },
  },
  {
    path: "gitlab/ci/:id",
    name: "GitlabCiBuildDetail",
    component: () => import("@/views/gitlab/ci-build/detail.vue"),
    meta: { title: "打包详情" },
  },
];
