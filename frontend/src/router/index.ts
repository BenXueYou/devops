import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";
import BasicLayout from "@/layouts/BasicLayout.vue";
import { dashboardRoutes } from "./modules/dashboard";
import { workspaceRoutes } from "./modules/workspace";
import { gitlabRoutes } from "./modules/gitlab";
import { configRoutes } from "./modules/config";
import { systemRoutes } from "./modules/system";

const routes: RouteRecordRaw[] = [
  {
    path: "/login",
    name: "Login",
    component: () => import("@/pages/LoginPage.vue"),
    meta: { public: true, title: "登录" },
  },
  {
    path: "/gitlab/auth/callback",
    alias: ["/auth/gitlab/callback"],
    name: "GitlabAuthCallback",
    component: () => import("@/pages/GitlabAuthCallbackPage.vue"),
    meta: { public: true, title: "GitLab 登录回调" },
  },
  {
    path: "/",
    component: BasicLayout,
    redirect: "/dashboard",
    children: [
      ...dashboardRoutes,
      ...workspaceRoutes,
      ...gitlabRoutes,
      ...configRoutes,
      ...systemRoutes,
    ],
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: "/login",
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to) => {
  const hasToken = Boolean(localStorage.getItem("token"));
  const isPublicRoute = Boolean(to.meta?.public);

  if (!hasToken && !isPublicRoute) {
    return {
      path: "/login",
      query: { redirect: to.fullPath },
    };
  }

  if (hasToken && to.path === "/login") {
    return "/dashboard";
  }

  return true;
});

export default router;
