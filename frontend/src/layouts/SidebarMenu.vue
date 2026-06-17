<template>
  <div class="sidebar-menu">
    <div class="brand" :class="{ collapse }">
      <el-icon class="brand-icon"><Monitor /></el-icon>
      <span v-if="!collapse">DevOps Studio</span>
    </div>

    <el-menu
      :default-active="activePath"
      :collapse="collapse"
      class="menu"
      router
      unique-opened
      background-color="transparent"
      text-color="var(--studio-text-subtle)"
      active-text-color="var(--studio-accent)"
    >
      <template v-for="group in menus" :key="group.key">
        <el-sub-menu v-if="group.children?.length" :index="group.key">
          <template #title>
            <el-icon v-if="group.icon"><component :is="group.icon" /></el-icon>
            <span>{{ group.title }}</span>
          </template>
          <el-menu-item
            v-for="item in group.children"
            :key="item.key"
            :index="item.route || item.key"
            @click="go(item.route)"
          >
            <el-icon v-if="item.icon"><component :is="item.icon" /></el-icon>
            <span>{{ item.title }}</span>
          </el-menu-item>
        </el-sub-menu>
        <el-menu-item v-else :index="group.route || group.key" @click="go(group.route)">
          <el-icon v-if="group.icon"><component :is="group.icon" /></el-icon>
          <span>{{ group.title }}</span>
        </el-menu-item>
      </template>
    </el-menu>

    <div class="aside-footer">
      <el-button text @click="$emit('toggleCollapse')">
        {{ collapse ? '展开' : '收起' }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  House,
  Folder,
  Files,
  Plus,
  Connection,
  Setting,
  Monitor,
  Document,
  ChatLineSquare,
} from "@element-plus/icons-vue";
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import type { SidebarMenuItem } from "@/types/navigation";

defineProps<{ collapse: boolean }>();
defineEmits<{ (e: "toggleCollapse"): void }>();

const route = useRoute();
const router = useRouter();

const activePath = computed(() => route.path);

const menus: SidebarMenuItem[] = [
  {
    key: "gitlab",
    title: "GitLab",
    icon: Connection,
    children: [
      { key: "gitlab-instances", title: "实例管理", route: "/gitlab/instances", icon: Connection },
      { key: "gitlab-projects", title: "项目浏览", route: "/gitlab/projects", icon: Files },
      { key: "gitlab-ci", title: "CI/CD 打包", route: "/gitlab/ci", icon: Monitor },
    ],
  },
  {
    key: "config",
    title: "配置中心",
    icon: Setting,
    children: [
      { key: "config-menu", title: "菜单配置", route: "/config/menu", icon: Setting },
      { key: "config-nginx", title: "Nginx 配置", route: "/config/nginx", icon: Document },
      { key: "config-i18n", title: "多语言配置", route: "/config/i18n", icon: ChatLineSquare },
    ],
  },
  {
    key: "dashboard",
    title: "工作台",
    icon: House,
    children: [{ key: "dashboard-home", title: "Dashboard", route: "/dashboard", icon: House }],
  },
  {
    key: "workspace",
    title: "工作区",
    icon: Folder,
    children: [
      { key: "workspace-templates", title: "项目模板", route: "/workspace/templates", icon: Files },
      { key: "workspace-create", title: "关联仓库", route: "/workspace/runtime/create", icon: Plus },
      { key: "workspace-list", title: "项目列表", route: "/workspace/runtime/workspaces", icon: Folder },
      { key: "workspace-tasks", title: "操作记录", route: "/workspace/runtime/tasks", icon: Monitor },
    ],
  },
  {
    key: "system",
    title: "系统",
    icon: Setting,
    children: [{ key: "system-settings", title: "系统设置", route: "/system/settings", icon: Setting }],
  },
];

function go(path?: string) {
  if (!path || path === route.path) {
    return;
  }
  router.push(path);
}
</script>

<style scoped lang="scss">
.sidebar-menu {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #0b1220, #0f172a);
}

.brand {
  height: 56px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #ffffff;
  border-bottom: 1px solid var(--studio-border);
  padding: 0 14px;
  font-weight: 600;
}

.brand.collapse {
  justify-content: center;
}

.brand-icon {
  color: var(--studio-accent);
}

.menu {
  flex: 1;
  border-right: none;
  padding-top: 8px;
  overflow-y: auto;
}

.menu :deep(.el-menu-item.is-active) {
  background-color: rgba(96, 165, 250, 0.2) !important;
}

.menu :deep(.el-sub-menu__title:hover),
.menu :deep(.el-menu-item:hover) {
  background-color: rgba(96, 165, 250, 0.12) !important;
}

.aside-footer {
  border-top: 1px solid var(--studio-border);
  padding: 10px;
  display: flex;
  justify-content: center;
}

.aside-footer :deep(.el-button) {
  color: #ffffff;
}
</style>
