import { createRouter, createWebHistory } from "vue-router";
import BasicLayout from "../layouts/BasicLayout.vue";
import LoginPage from "../pages/LoginPage.vue";
import GitlabAuthCallbackPage from "../pages/GitlabAuthCallbackPage.vue";
import DashboardPage from "../pages/DashboardPage.vue";
import ConfigMenuPage from "../pages/ConfigMenuPage.vue";
import GitlabProjectsPage from "../pages/GitlabProjectsPage.vue";
import WorkspaceCreatePage from "../pages/WorkspaceCreatePage.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/login",
      component: LoginPage,
    },
    {
      path: "/auth/gitlab/callback",
      component: GitlabAuthCallbackPage,
    },
    {
      path: "/",
      component: BasicLayout,
      redirect: "/dashboard",
      children: [
        { path: "dashboard", component: DashboardPage },
        { path: "config/menu", component: ConfigMenuPage },
        { path: "gitlab/projects", component: GitlabProjectsPage },
        { path: "workspace/create", component: WorkspaceCreatePage },
      ],
    },
  ],
});

router.beforeEach((to) => {
  const token = localStorage.getItem("token");

  if (to.path === "/auth/gitlab/callback") {
    return true;
  }

  if (to.path === "/login") {
    if (token) {
      return "/dashboard";
    }
    return true;
  }

  if (!token) {
    return "/login";
  }

  return true;
});

export default router;
