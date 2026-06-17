<template>
  <div class="ci-page">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <span>CI/CD 打包任务</span>
          <div class="header-actions">
            <el-select
              v-model="activeInstanceId"
              class="instance-select"
              placeholder="GitLab 实例"
              :disabled="!instances.length"
              @change="handleInstanceChange"
            >
              <el-option v-for="item in instances" :key="item.id" :label="item.name" :value="item.id" />
            </el-select>
            <el-button :loading="taskLoading" @click="loadTasks">刷新</el-button>
            <el-button type="primary" :disabled="!activeInstanceId" @click="openCreateDialog">新建</el-button>
          </div>
        </div>
      </template>

      <el-table v-loading="taskLoading" :data="tasks" stripe row-key="id">
        <el-table-column prop="id" label="任务ID" width="90" />
        <el-table-column label="任务名称" min-width="180">
          <template #default="{ row }">{{ row.taskName || row.productName }}</template>
        </el-table-column>
        <el-table-column prop="version" label="版本" width="140" />
        <el-table-column prop="description" label="描述" min-width="220" show-overflow-tooltip />
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="taskStatusTag(row.status)">{{ taskStatusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="仓库" width="160">
          <template #default="{ row }">{{ row.successCount }}/{{ row.projectCount }} 成功</template>
        </el-table-column>
        <el-table-column label="创建时间" width="190">
          <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-space>
              <el-button text size="small" @click="openTask(row.id)">详情</el-button>
              <el-button text size="small" @click="refreshTask(row.id)">刷新</el-button>
              <el-button text size="small" type="primary" @click="rebuildTask(row.id)">重新打包</el-button>
            </el-space>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <CiBuildCreateDialog
      v-model="dialogVisible"
      :form="form"
      :namespace-options="namespaceOptions"
      :selectable-projects="selectableProjects"
      :selected-projects="selectedProjects"
      :selected-refs="selectedRefs"
      :branch-options="branchOptions"
      :branch-loading="branchLoading"
      :namespace-loading="namespaceLoading"
      :project-loading="projectLoading"
      :submitting="submitting"
      :can-submit="canSubmit"
      @submit="submitBuild"
      @reset="resetForm"
      @branch-dropdown="handleBranchDropdown"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  getBranches,
  getCiBuildTasks,
  getInstances,
  getNamespaces,
  getProjects,
  rebuildCiBuildTask,
  refreshCiBuildTask,
  triggerCiBuild,
  GITLAB_ACTIVE_INSTANCE_STORAGE_KEY,
  type CiBuildTask,
} from "@/api/gitlab";
import { unwrapApiData } from "@/api/http";
import CiBuildCreateDialog from "./ci-build/components/CiBuildCreateDialog.vue";
import { formatDate, taskStatusTag, taskStatusText } from "./ci-build/status";
import type { CiBuildFormState, NamespaceOption, ProjectRow } from "./ci-build/types";

interface GitlabInstanceOption {
  id: number;
  name: string;
}

const router = useRouter();
const instances = ref<GitlabInstanceOption[]>([]);
const activeInstanceId = ref<number | null>(readActiveInstanceId());
const projects = ref<ProjectRow[]>([]);
const namespaceOptions = ref<NamespaceOption[]>([]);
const projectsByNamespace = new Map<number, ProjectRow[]>();
const tasks = ref<CiBuildTask[]>([]);
const dialogVisible = ref(false);
const namespaceLoading = ref(false);
const projectLoading = ref(false);
const taskLoading = ref(false);
const submitting = ref(false);
const selectedRefs = reactive<Record<number, string>>({});
const branchOptions = reactive<Record<number, string[]>>({});
const branchLoading = reactive<Record<number, boolean>>({});

const form = reactive<CiBuildFormState>({
  taskName: "",
  version: "",
  description: "",
  namespaceIds: [] as number[],
  projectIds: [] as number[],
});

const selectableProjects = computed(() => {
  return projects.value;
});

const selectedProjects = computed(() => projects.value.filter((item) => form.projectIds.includes(item.id)));
const canSubmit = computed(() => {
  return Boolean(
    activeInstanceId.value &&
      form.taskName.trim() &&
      form.version.trim() &&
      selectedProjects.value.length &&
      selectedProjects.value.every((project) => selectedRefs[project.id]),
  );
});

watch(
  () => form.namespaceIds.slice(),
  async () => {
    await loadSelectedNamespaceProjects();
    const allowed = new Set(selectableProjects.value.map((item) => item.id));
    form.projectIds = form.projectIds.filter((id) => allowed.has(id));
  },
);

watch(
  () => form.projectIds.slice(),
  () => {
    for (const project of selectedProjects.value) {
      if (!selectedRefs[project.id]) {
        selectedRefs[project.id] = project.defaultBranch || "main";
      }
      void loadBranches(project);
    }
  },
);

function readActiveInstanceId(): number | null {
  const raw = localStorage.getItem(GITLAB_ACTIVE_INSTANCE_STORAGE_KEY);
  const value = raw ? Number(raw) : NaN;
  return Number.isFinite(value) ? value : null;
}

function writeActiveInstanceId(id: number | null) {
  activeInstanceId.value = id;
  if (id) {
    localStorage.setItem(GITLAB_ACTIVE_INSTANCE_STORAGE_KEY, String(id));
  } else {
    localStorage.removeItem(GITLAB_ACTIVE_INSTANCE_STORAGE_KEY);
  }
}

function getNamespace(pathWithNamespace: string): string {
  const parts = pathWithNamespace.split("/").filter(Boolean);
  return parts.length > 1 ? parts.slice(0, -1).join("/") : "(无分组)";
}

async function loadInstances() {
  const response = await getInstances();
  const rows = unwrapApiData(response.data) as Array<{ id: number; name: string }>;
  instances.value = rows.map((item) => ({ id: item.id, name: item.name }));
  if (!instances.value.some((item) => item.id === activeInstanceId.value)) {
    writeActiveInstanceId(instances.value[0]?.id ?? null);
  }
}

async function loadNamespaces() {
  if (!activeInstanceId.value) {
    namespaceOptions.value = [];
    return;
  }

  namespaceLoading.value = true;
  try {
    const pageSize = 100;
    let page = 1;
    const rows: NamespaceOption[] = [];

    while (true) {
      const response = await getNamespaces({ instanceId: activeInstanceId.value, page, pageSize });
      const result = unwrapApiData(response.data);
      rows.push(...result.items);

      if (result.items.length < pageSize || rows.length >= result.total) {
        break;
      }
      page += 1;
    }

    namespaceOptions.value = rows.sort((a, b) => a.fullPath.localeCompare(b.fullPath));
  } finally {
    namespaceLoading.value = false;
  }
}

async function loadSelectedNamespaceProjects() {
  if (!activeInstanceId.value || !form.namespaceIds.length) {
    projects.value = [];
    return;
  }

  projectLoading.value = true;
  try {
    for (const namespaceId of form.namespaceIds) {
      if (!projectsByNamespace.has(namespaceId)) {
        projectsByNamespace.set(namespaceId, await loadNamespaceProjects(namespaceId));
      }
    }

    projects.value = form.namespaceIds.flatMap((namespaceId) => projectsByNamespace.get(namespaceId) || []);
  } finally {
    projectLoading.value = false;
  }
}

async function loadNamespaceProjects(namespaceId: number): Promise<ProjectRow[]> {
  if (!activeInstanceId.value) {
    return [];
  }

  const pageSize = 100;
  let page = 1;
  const rows: ProjectRow[] = [];

  while (true) {
    const response = await getProjects({ instanceId: activeInstanceId.value, namespaceId, page, pageSize });
    const result = unwrapApiData(response.data);
    rows.push(
      ...result.items.map((item) => {
        const pathWithNamespace = item.pathWithNamespace || item.name;
        return {
          id: Number(item.id),
          name: item.name,
          namespaceId,
          namespace: getNamespace(pathWithNamespace),
          pathWithNamespace,
          defaultBranch: item.defaultBranch || "main",
        };
      }),
    );

    if (result.items.length < pageSize || rows.length >= result.total) {
      return rows;
    }
    page += 1;
  }
}

async function loadBranches(row: ProjectRow) {
  if (!activeInstanceId.value || branchOptions[row.id]?.length || branchLoading[row.id]) {
    return;
  }
  branchLoading[row.id] = true;
  try {
    const response = await getBranches({ instanceId: activeInstanceId.value, projectId: row.id, page: 1, pageSize: 100 });
    const result = unwrapApiData(response.data);
    branchOptions[row.id] = result.items.map((item) => item.name);
    if (!selectedRefs[row.id]) {
      selectedRefs[row.id] = branchOptions[row.id].includes(row.defaultBranch)
        ? row.defaultBranch
        : branchOptions[row.id][0] || row.defaultBranch || "main";
    }
  } finally {
    branchLoading[row.id] = false;
  }
}

function handleBranchDropdown(row: ProjectRow, visible: boolean) {
  if (visible) {
    void loadBranches(row);
  }
}

async function handleInstanceChange(value: number) {
  writeActiveInstanceId(value);
  resetForm();
  clearBranchCache();
  namespaceOptions.value = [];
  projectsByNamespace.clear();
  projects.value = [];
  await loadTasks();
}

async function openCreateDialog() {
  if (!activeInstanceId.value) {
    ElMessage.warning("请先选择 GitLab 实例");
    return;
  }
  dialogVisible.value = true;
  if (!namespaceOptions.value.length) {
    try {
      await loadNamespaces();
    } catch {
      ElMessage.error("加载分组失败");
    }
  }
}

async function submitBuild() {
  if (!activeInstanceId.value || !canSubmit.value) {
    return;
  }
  submitting.value = true;
  try {
    const response = await triggerCiBuild({
      instanceId: activeInstanceId.value,
      productName: form.taskName.trim(),
      taskName: form.taskName.trim(),
      version: form.version.trim(),
      description: form.description.trim(),
      projects: selectedProjects.value.map((row) => ({
        projectId: row.id,
        projectName: row.name,
        pathWithNamespace: row.pathWithNamespace,
        ref: selectedRefs[row.id],
      })),
    });
    const task = unwrapApiData(response.data);
    dialogVisible.value = false;
    await loadTasks();
    ElMessage.success("打包任务已触发");
    await router.push({ name: "GitlabCiBuildDetail", params: { id: task.id } });
  } finally {
    submitting.value = false;
  }
}

async function loadTasks() {
  taskLoading.value = true;
  try {
    const response = await getCiBuildTasks({ instanceId: activeInstanceId.value ?? undefined, page: 1, pageSize: 50 });
    tasks.value = unwrapApiData(response.data).items;
  } finally {
    taskLoading.value = false;
  }
}

async function openTask(id: number) {
  await router.push({ name: "GitlabCiBuildDetail", params: { id } });
}

async function refreshTask(id: number) {
  await refreshCiBuildTask(id);
  await loadTasks();
  ElMessage.success("状态已刷新");
}

async function rebuildTask(id: number) {
  try {
    await ElMessageBox.confirm("将按原仓库和分支重新触发一轮打包，是否继续？", "重新打包", {
      type: "warning",
      confirmButtonText: "重新打包",
      cancelButtonText: "取消",
    });
  } catch {
    return;
  }
  const response = await rebuildCiBuildTask(id);
  const task = unwrapApiData(response.data);
  await loadTasks();
  ElMessage.success("已重新触发打包");
  await router.push({ name: "GitlabCiBuildDetail", params: { id: task.id } });
}

function resetForm() {
  form.taskName = "";
  form.version = "";
  form.description = "";
  form.namespaceIds = [];
  form.projectIds = [];
  projects.value = [];
  Object.keys(selectedRefs).forEach((key) => delete selectedRefs[Number(key)]);
}

function clearBranchCache() {
  Object.keys(branchOptions).forEach((key) => delete branchOptions[Number(key)]);
}

onMounted(async () => {
  await loadInstances();
  await loadTasks();
});
</script>

<style scoped lang="scss">
.ci-page {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.card-header,
.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.card-header {
  justify-content: space-between;
}

.instance-select {
  width: 220px;
}
</style>
