<template>
  <div class="header-bar">
    <div class="header-left">
      <el-button link @click="$emit('toggleCollapse')">
        <el-icon><Fold v-if="!collapse" /><Expand v-else /></el-icon>
      </el-button>
      <div class="logo-wrap">
        <el-icon><Monitor /></el-icon>
        <span>Workspace Orchestrator</span>
      </div>
      <el-breadcrumb separator="/" class="breadcrumb">
        <el-breadcrumb-item v-for="(item, idx) in breadcrumbs" :key="idx">
          {{ item }}
        </el-breadcrumb-item>
      </el-breadcrumb>
    </div>

    <div class="header-right">
      <el-tag type="info" effect="plain">Local</el-tag>
      <el-dropdown @command="handleCommand">
        <span class="user-trigger">
          <el-avatar :size="28">D</el-avatar>
          <span>Dev User</span>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">个人信息</el-dropdown-item>
            <el-dropdown-item command="preferences">偏好设置</el-dropdown-item>
            <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Monitor, Fold, Expand } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useUserStore } from "@/store/user";

defineProps<{ collapse: boolean }>();
defineEmits<{ (e: "toggleCollapse"): void }>();

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const breadcrumbs = computed(() => {
  const matchedTitles = route.matched
    .map((item) => item.meta?.title)
    .filter((item): item is string => typeof item === "string");

  if (matchedTitles.length === 0) {
    return ["Dashboard"];
  }
  return ["DevOps Studio", ...matchedTitles];
});

async function handleCommand(command: string | number | object) {
  if (command !== "logout") {
    return;
  }

  userStore.clearAuth();
  ElMessage.success("已退出登录");
  await router.replace("/login");
}
</script>

<style scoped lang="scss">
.header-bar {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--studio-text);
  font-weight: 600;
}

.breadcrumb {
  margin-left: 8px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--studio-text);
  cursor: pointer;
}
</style>
