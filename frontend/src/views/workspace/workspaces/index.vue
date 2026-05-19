<template>
  <div class="workspace-grid" v-loading="loading">
    <el-card v-for="item in workspaceStore.runtimeWorkspaces" :key="item.id" class="workspace-card" shadow="hover">
      <div class="card-title">{{ item.workspaceName }}</div>
      <div class="card-meta">{{ item.currentBranch }}</div>
      <div class="card-meta">最近使用: {{ item.lastUsedAt }}</div>
      <div class="card-meta">
        状态:
        <el-tag :type="item.status === 'running' ? 'success' : item.status === 'idle' ? 'warning' : 'info'">
          {{ item.status }}
        </el-tag>
      </div>
      <el-space wrap>
        <el-button text size="small" @click="toggleFavorite(item)">
          {{ item.favorite ? '已取消收藏' : '已收藏' }}
        </el-button>
        <el-button text size="small" @click="syncWorkspace(item.id)">同步</el-button>
        <el-button text size="small" type="primary" @click="pushWorkspace(item)">推送远程</el-button>
        <el-button
          v-if="item.isArchived"
          text
          size="small"
          type="primary"
          @click="downloadWorkspace(item.id, item.workspaceName)"
        >
          下载初始化代码
        </el-button>
        <el-button v-else text size="small" @click="archiveWorkspace(item.id)">归档</el-button>
        <!-- <el-button text size="small" @click="openWorkspace(item.id)">打开 VSCode</el-button> -->
        <!-- <el-button text size="small" @click="openWorkspaceTerminal(item.id)">打开终端</el-button> -->
        <el-button text size="small" type="danger" @click="cleanupWorkspace(item.taskId)">清理</el-button>
      </el-space>
    </el-card>
  </div>

  <el-dialog v-model="namespaceDialog.visible" title="选择命名空间" width="520px">
    <el-form label-width="110px">
      <el-form-item label="命名空间">
        <el-select
          v-model="namespaceDialog.selectedNamespaceId"
          placeholder="请选择命名空间（可搜索）"
          style="width: 100%"
          filterable
          clearable
        >
          <el-option :value="0" label="默认命名空间" />
          <el-option
            v-for="item in namespaceDialog.options"
            :key="item.id"
            :label="`${item.fullPath} (${item.name})`"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="namespaceDialog.visible = false">取消</el-button>
      <el-button type="primary" :loading="namespaceDialog.submitting" @click="confirmPushWorkspace">推送</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { onMounted, reactive } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { getGitlabNamespaces } from "@/api/gitlab";
import { useWorkspaceStore } from "@/stores/workspace";
import { useAsyncState } from "@/hooks/useAsyncState";
import type { WorkspaceRow } from "@/types/dashboard";

const workspaceStore = useWorkspaceStore();
const { loading, run } = useAsyncState();
const namespaceDialog = reactive({
  visible: false,
  options: [] as Array<{ id: number; name: string; fullPath: string }>,
  selectedNamespaceId: 0,
  targetWorkspace: null as WorkspaceRow | null,
  submitting: false,
});

onMounted(async () => {
  await run(async () => {
    await workspaceStore.fetchRuntimeWorkspaces();
  });
});

async function toggleFavorite(item: { id: string; favorite?: boolean }) {
  const result = await run(async () => {
    await workspaceStore.toggleWorkspaceFavorite(item.id, !item.favorite);
    return true;
  });

  if (result) {
    ElMessage.success(item.favorite ? "已取消收藏" : "已收藏");
  }
}

async function syncWorkspace(id: string) {
  const result = await run(async () => {
    await workspaceStore.syncWorkspace(id);
    return true;
  });

  if (result) {
    ElMessage.success("已开始同步");
  }
}

async function pushWorkspace(item: WorkspaceRow) {
  const namespaces = await run(async () => getGitlabNamespaces());
  if (!namespaces) {
    return;
  }

  namespaceDialog.options = namespaces;
  namespaceDialog.targetWorkspace = item;
  namespaceDialog.selectedNamespaceId = 0;
  namespaceDialog.visible = true;
}

async function downloadWorkspace(id: string, workspaceName: string) {
  const blob = await run(async () => workspaceStore.downloadWorkspacePackage(id));
  if (!blob) {
    return;
  }

  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = `${workspaceName}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  ElMessage.success("初始化代码包下载已开始");
}

async function openWorkspace(id: string) {
  const result = await run(async () => {
    await workspaceStore.openWorkspace(id);
    return true;
  });

  if (result) {
    ElMessage.success("已请求打开 VSCode");
  }
}

async function openWorkspaceTerminal(id: string) {
  const result = await run(async () => {
    await workspaceStore.openWorkspaceTerminal(id);
    return true;
  });

  if (result) {
    ElMessage.success("已请求打开终端");
  }
}

async function cleanupWorkspace(taskId: string) {
  try {
    await ElMessageBox.confirm("将清理该工作区对应的任务目录，是否继续？", "清理工作区", {
      type: "warning",
      confirmButtonText: "清理",
      cancelButtonText: "取消",
      confirmButtonClass: "el-button--danger",
    });
  } catch {
    return;
  }

  const result = await run(async () => {
    await workspaceStore.cleanupWorkspace(taskId);
    return true;
  });

  if (result) {
    ElMessage.success("工作区已清理");
  }
}

async function archiveWorkspace(id: string) {
  const result = await run(async () => {
    await workspaceStore.archiveWorkspace(id);
    return true;
  });

  if (result) {
    ElMessage.success("工作区已归档并生成压缩包");
  }
}

async function confirmPushWorkspace() {
  const target = namespaceDialog.targetWorkspace;
  if (!target) {
    namespaceDialog.visible = false;
    return;
  }

  namespaceDialog.submitting = true;
  const result = await run(async () => {
    return workspaceStore.pushWorkspace(target.id, {
      projectName: target.workspaceName,
      namespaceId: namespaceDialog.selectedNamespaceId || undefined,
    });
  });
  namespaceDialog.submitting = false;

  if (!result) {
    return;
  }

  namespaceDialog.visible = false;
  if (result.projectWebUrl) {
    ElMessage.success(`已推送到远程仓库: ${result.projectWebUrl}`);
    return;
  }

  ElMessage.success("已推送到远程仓库");
}
</script>

<style scoped lang="scss">
.workspace-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 12px;
}

.workspace-card {
  .card-title {
    font-size: 16px;
    font-weight: 600;
    margin-bottom: 8px;
  }

  .card-meta {
    color: var(--studio-text-subtle);
    margin-bottom: 8px;
    font-size: 12px;
  }
}
</style>
