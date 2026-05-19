import type { RouteRecordRaw } from "vue-router";

export const workspaceRoutes: RouteRecordRaw[] = [
  {
    path: "workspace/templates",
    name: "WorkspaceTemplates",
    component: () => import("@/views/workspace/templates/index.vue"),
    meta: { title: "项目模板" },
  },
  {
    path: "workspace/templates/create",
    name: "WorkspaceTemplateCreate",
    component: () => import("@/views/workspace/templates/create.vue"),
    meta: { title: "创建模板" },
  },
  {
    path: "workspace/templates/:id/edit",
    name: "WorkspaceTemplateEdit",
    component: () => import("@/views/workspace/templates/edit.vue"),
    meta: { title: "编辑模板" },
  },
  {
    path: "workspace/runtime/create",
    name: "RuntimeCreate",
    component: () => import("@/views/workspace/runtime/create.vue"),
    meta: { title: "创建仓库" },
  },
  {
    path: "workspace/runtime/tasks",
    name: "RuntimeTasks",
    component: () => import("@/views/workspace/runtime/tasks.vue"),
    meta: { title: "操作记录" },
  },
  {
    path: "workspace/runtime/tasks/:id",
    name: "RuntimeTaskDetail",
    component: () => import("@/views/workspace/runtime/task-detail.vue"),
    meta: { title: "任务详情" },
  },
  {
    path: "workspace/runtime/workspaces",
    name: "RuntimeWorkspaces",
    component: () => import("@/views/workspace/workspaces/index.vue"),
    meta: { title: "项目列表" },
  },
];
