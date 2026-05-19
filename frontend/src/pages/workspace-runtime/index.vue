<template>
  <section class="runtime-workspace-page">
    <el-card>
      <template #header>
        <div class="header-row">
          <span>Workspace Runtime Management</span>
          <div class="header-actions">
            <el-input v-model="keyword" size="small" placeholder="搜索 workspace / rootDir" clearable />
            <el-switch v-model="onlyFavorite" size="small" active-text="仅收藏" />
            <el-button size="small" :loading="loading" @click="loadWorkspaces">刷新</el-button>
          </div>
        </div>
      </template>

      <el-table :data="filteredWorkspaces" border stripe row-key="id" v-loading="loading" empty-text="暂无 Runtime Workspace">
        <el-table-column prop="id" label="ID" width="90" />
        <el-table-column prop="workspaceName" label="Workspace" min-width="180" />
        <el-table-column prop="rootDir" label="RootDir" min-width="260" show-overflow-tooltip />
        <el-table-column prop="status" label="Status" width="120" />
        <el-table-column prop="createdAt" label="Created" min-width="170" />
        <el-table-column prop="lastUsedAt" label="LastUsed" min-width="170" />
        <el-table-column label="Actions" width="460">
          <template #default="{ row }">
            <el-space>
              <el-button size="small" @click="openDetail(row)">详情</el-button>
              <el-button size="small" @click="openWorkspace(row)">Open VSCode</el-button>
              <el-button size="small" @click="openTerminal(row)">Open Terminal</el-button>
              <el-button size="small" type="primary" @click="reopen(row)">Reopen</el-button>
              <el-button size="small" type="success" @click="sync(row)">Sync</el-button>
              <el-button size="small" type="warning" @click="toggleFavorite(row)">
                {{ row.favorite ? "Unfavorite" : "Favorite" }}
              </el-button>
              <el-button size="small" type="warning" @click="archive(row)">Archive</el-button>
              <el-button size="small" type="danger" plain @click="cleanup(row)">Cleanup</el-button>
            </el-space>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-drawer v-model="detailVisible" title="Runtime Workspace Detail" size="50%">
      <el-descriptions v-if="current" :column="1" border>
        <el-descriptions-item label="Workspace ID">{{ current.id }}</el-descriptions-item>
        <el-descriptions-item label="Workspace Name">{{ current.workspaceName }}</el-descriptions-item>
        <el-descriptions-item label="RootDir">{{ current.rootDir }}</el-descriptions-item>
        <el-descriptions-item label="Status">{{ current.status }}</el-descriptions-item>
        <el-descriptions-item label="Git Instance">{{ current.gitInstanceId }}</el-descriptions-item>
        <el-descriptions-item label="Current Branch">{{ current.currentBranch || "-" }}</el-descriptions-item>
        <el-descriptions-item label="Related Task">{{ current.taskId }}</el-descriptions-item>
        <el-descriptions-item label="Last Sync">{{ current.lastSyncAt || "-" }}</el-descriptions-item>
        <el-descriptions-item label="Last Used">{{ current.lastUsedAt || "-" }}</el-descriptions-item>
      </el-descriptions>
      <el-empty v-else description="请选择 Workspace" />
    </el-drawer>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import {
  archiveRuntimeWorkspace,
  cleanupRuntimeTask,
  getRuntimeWorkspaceDetail,
  getRuntimeWorkspaces,
  openRuntimeWorkspace,
  openRuntimeWorkspaceTerminal,
  reopenRuntimeWorkspace,
  setRuntimeWorkspaceFavorite,
  syncRuntimeWorkspace,
} from "../../api/runtime";
import type { ApiEnvelope, RuntimeWorkspace } from "../workspace/types";

const loading = ref(false);
const workspaces = ref<RuntimeWorkspace[]>([]);
const current = ref<RuntimeWorkspace | null>(null);
const detailVisible = ref(false);
const keyword = ref("");
const onlyFavorite = ref(false);

const filteredWorkspaces = computed(() => {
  const trimmed = keyword.value.trim().toLowerCase();
  return workspaces.value.filter((item) => {
    if (onlyFavorite.value && !item.favorite) {
      return false;
    }

    if (!trimmed) {
      return true;
    }

    return (
      item.workspaceName.toLowerCase().includes(trimmed) ||
      item.rootDir.toLowerCase().includes(trimmed) ||
      String(item.id).includes(trimmed)
    );
  });
});

async function loadWorkspaces() {
  loading.value = true;
  try {
    const response = await getRuntimeWorkspaces();
    workspaces.value = (response.data as ApiEnvelope<RuntimeWorkspace[]>).data;
  } catch {
    ElMessage.error("加载 Workspace 列表失败");
  } finally {
    loading.value = false;
  }
}

async function openDetail(row: RuntimeWorkspace) {
  try {
    const response = await getRuntimeWorkspaceDetail(row.id);
    current.value = (response.data as ApiEnvelope<RuntimeWorkspace>).data;
    detailVisible.value = true;
  } catch {
    ElMessage.error("加载 Workspace 详情失败");
  }
}

async function reopen(row: RuntimeWorkspace) {
  try {
    await reopenRuntimeWorkspace(row.id);
    ElMessage.success("Workspace 已 Reopen");
    await loadWorkspaces();
    if (current.value?.id === row.id) {
      await openDetail(row);
    }
  } catch {
    ElMessage.error("Workspace Reopen 失败");
  }
}

async function openWorkspace(row: RuntimeWorkspace) {
  try {
    await openRuntimeWorkspace(row.id);
    ElMessage.success("已打开 VSCode");
    await loadWorkspaces();
  } catch {
    ElMessage.error("打开 VSCode 失败");
  }
}

async function openTerminal(row: RuntimeWorkspace) {
  try {
    await openRuntimeWorkspaceTerminal(row.id);
    ElMessage.success("已打开终端");
    await loadWorkspaces();
  } catch {
    ElMessage.error("打开终端失败");
  }
}

async function toggleFavorite(row: RuntimeWorkspace) {
  try {
    await setRuntimeWorkspaceFavorite(row.id, !row.favorite);
    ElMessage.success(!row.favorite ? "已收藏" : "已取消收藏");
    await loadWorkspaces();
  } catch {
    ElMessage.error("更新收藏状态失败");
  }
}

async function sync(row: RuntimeWorkspace) {
  try {
    await syncRuntimeWorkspace(row.id);
    ElMessage.success("Workspace Sync 完成");
    await loadWorkspaces();
    if (current.value?.id === row.id) {
      await openDetail(row);
    }
  } catch {
    ElMessage.error("Workspace Sync 失败");
  }
}

async function archive(row: RuntimeWorkspace) {
  try {
    await archiveRuntimeWorkspace(row.id);
    ElMessage.success("Workspace 已 Archive");
    await loadWorkspaces();
    if (current.value?.id === row.id) {
      await openDetail(row);
    }
  } catch {
    ElMessage.error("Workspace Archive 失败");
  }
}

async function cleanup(row: RuntimeWorkspace) {
  try {
    await cleanupRuntimeTask(row.taskId);
    ElMessage.success("Workspace Cleanup 完成");
    await loadWorkspaces();
    if (current.value?.id === row.id) {
      await openDetail(row);
    }
  } catch {
    ElMessage.error("Workspace Cleanup 失败");
  }
}

onMounted(async () => {
  await loadWorkspaces();
});
</script>

<style scoped>
.runtime-workspace-page {
  display: grid;
  gap: 16px;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}
</style>
