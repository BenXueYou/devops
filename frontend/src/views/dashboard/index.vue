<template>
  <div class="dashboard-page" v-loading="loading">
    <el-row :gutter="12" class="stat-row">
      <el-col v-for="item in statCards" :key="item.label" :span="24" :md="8" :lg="4">
        <el-card shadow="hover" class="stat-card">
          <div class="label">{{ item.label }}</div>
          <div class="value">{{ item.value }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12">
      <el-col :span="24" :lg="14">
        <el-card class="panel-card" header="最近 Workspace">
          <el-table :data="dashboardStore.workspaces" stripe>
            <el-table-column prop="workspaceName" label="workspaceName" min-width="180" />
            <el-table-column prop="rootDir" label="rootDir" min-width="220" />
            <el-table-column prop="lastUsedAt" label="lastUsedAt" width="160" />
            <el-table-column label="status" width="120">
              <template #default="scope">
                <el-tag :type="workspaceTagType(scope.row.status)">{{ scope.row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="320" fixed="right">
              <template #default="scope">
                <el-space>
                  <el-button size="small" text type="primary" @click="pushWorkspace(scope.row)">推送远程</el-button>
                  <el-button
                    v-if="scope.row.isArchived"
                    size="small"
                    text
                    type="primary"
                    @click="downloadWorkspace(scope.row)"
                  >
                    下载初始化代码
                  </el-button>
                  <el-button v-else size="small" text @click="archiveWorkspace(scope.row)">归档</el-button>
                  <el-button size="small" text @click="syncWorkspace(scope.row)">同步</el-button>
                  <el-button size="small" text type="danger" @click="cleanupWorkspace(scope.row)">清理</el-button>
                </el-space>
              </template>
            </el-table-column>
          </el-table>
        </el-card>

        <el-card class="panel-card" header="最近 Runtime Task">
          <el-table :data="dashboardStore.tasks">
            <el-table-column prop="taskId" label="taskId" width="120" />
            <el-table-column prop="workspaceName" label="workspaceName" min-width="160" />
            <el-table-column label="status" width="120">
              <template #default="scope">
                <el-tag :type="taskTagType(scope.row.status)">{{ scope.row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="progress" min-width="170">
              <template #default="scope">
                <el-progress :percentage="scope.row.progress" :status="progressStatus(scope.row.status)" />
              </template>
            </el-table-column>
            <el-table-column prop="createdAt" label="createdAt" width="160" />
          </el-table>
        </el-card>
      </el-col>

      <el-col :span="24" :lg="10">
        <el-card class="panel-card" header="收藏 Blueprint">
          <div class="blueprint-grid">
            <el-card v-for="item in dashboardStore.blueprints" :key="item.id" class="blueprint-item" shadow="hover">
              <div class="name">{{ item.name }}</div>
              <div class="meta">项目数: {{ item.projectCount }}</div>
              <div class="meta">最近使用: {{ item.lastUsedAt }}</div>
              <el-space>
                <el-button text size="small">Create Workspace</el-button>
                <el-button text size="small">Edit</el-button>
                <el-button text size="small">Duplicate</el-button>
              </el-space>
            </el-card>
          </div>
        </el-card>

        <el-card class="panel-card" header="GitLab 实例状态">
          <el-table :data="dashboardStore.gitlabHealth" size="small">
            <el-table-column prop="gitlabName" label="gitlabName" min-width="130" />
            <el-table-column prop="url" label="url" min-width="200" />
            <el-table-column label="status" width="120">
              <template #default="scope">
                <el-tag :type="scope.row.status === 'online' ? 'success' : 'danger'">
                  {{ scope.row.status }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="tokenStatus" width="120">
              <template #default="scope">
                <el-tag :type="scope.row.tokenStatus === 'valid' ? 'success' : 'warning'">
                  {{ scope.row.tokenStatus }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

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
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { getGitlabNamespaces } from "@/api/gitlab";
import { useDashboardStore } from "@/stores/dashboard";
import { useWorkspaceStore } from "@/stores/workspace";
import { useAsyncState } from "@/hooks/useAsyncState";
import type { WorkspaceRow } from "@/types/dashboard";
import type { RuntimeStatus } from "@/types/runtime";

const dashboardStore = useDashboardStore();
const workspaceStore = useWorkspaceStore();
const { loading, run } = useAsyncState();
const namespaceDialog = reactive({
  visible: false,
  options: [] as Array<{ id: number; name: string; fullPath: string }>,
  selectedNamespaceId: 0,
  targetWorkspace: null as WorkspaceRow | null,
  submitting: false,
});

const statCards = computed(() => {
  const summary = dashboardStore.summary;
  if (!summary) {
    return [];
  }
  return [
    { label: "Workspace 数量", value: summary.workspaceCount },
    { label: "Blueprint 数量", value: summary.blueprintCount },
    { label: "Runtime Task 数量", value: summary.runtimeTaskCount },
    { label: "GitLab 实例数量", value: summary.gitlabInstanceCount },
    { label: "最近失败任务数", value: summary.failedTaskCount },
  ];
});

function workspaceTagType(status: "running" | "idle" | "archived") {
  if (status === "running") return "success";
  if (status === "idle") return "warning";
  return "info";
}

function taskTagType(status: RuntimeStatus) {
  if (status === "success") return "success";
  if (status === "failed") return "danger";
  if (status === "running") return "warning";
  return "info";
}

function progressStatus(status: RuntimeStatus): "success" | "exception" | undefined {
  if (status === "success") return "success";
  if (status === "failed") return "exception";
  return undefined;
}

async function pushWorkspace(row: WorkspaceRow) {
  const namespaces = await run(async () => getGitlabNamespaces());
  if (!namespaces) {
    return;
  }

  namespaceDialog.options = namespaces;
  namespaceDialog.targetWorkspace = row;
  namespaceDialog.selectedNamespaceId = 0;
  namespaceDialog.visible = true;
}

async function downloadWorkspace(row: WorkspaceRow) {
  const blob = await run(async () => workspaceStore.downloadWorkspacePackage(row.id));
  if (!blob) {
    return;
  }

  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = `${row.workspaceName}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  ElMessage.success("初始化代码包下载已开始");
}

async function archiveWorkspace(row: WorkspaceRow) {
  const result = await run(async () => {
    await workspaceStore.archiveWorkspace(row.id);
    return true;
  });

  if (!result) {
    return;
  }

  ElMessage.success("工作区已归档并生成压缩包");
  await dashboardStore.refresh();
}

async function syncWorkspace(row: WorkspaceRow) {
  const result = await run(async () => {
    await workspaceStore.syncWorkspace(row.id);
    return true;
  });

  if (!result) {
    return;
  }

  ElMessage.success("已开始同步");
  await dashboardStore.refresh();
}

async function cleanupWorkspace(row: WorkspaceRow) {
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
    await workspaceStore.cleanupWorkspace(row.taskId);
    return true;
  });

  if (!result) {
    return;
  }

  ElMessage.success("工作区已清理");
  await dashboardStore.refresh();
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
  } else {
    ElMessage.success("已推送到远程仓库");
  }
  await dashboardStore.refresh();
}

onMounted(async () => {
  await run(async () => {
    await dashboardStore.refresh();
  });
});
</script>

<style scoped lang="scss">
.dashboard-page {
  display: grid;
  gap: 12px;
}

.stat-row {
  margin-bottom: 4px;
}

.stat-card {
  .label {
    font-size: 12px;
    color: var(--studio-text-subtle);
  }

  .value {
    font-size: 24px;
    margin-top: 8px;
    color: var(--studio-text);
    font-weight: 700;
  }
}

.panel-card {
  margin-bottom: 12px;
}

.blueprint-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 10px;
}

.blueprint-item {
  .name {
    font-weight: 600;
    margin-bottom: 8px;
  }

  .meta {
    font-size: 12px;
    color: var(--studio-text-subtle);
    margin-bottom: 6px;
  }
}
</style>
