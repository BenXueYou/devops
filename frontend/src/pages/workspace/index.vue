<template>
  <section class="workspace-page">
    <WorkspaceForm :model="form" :instances="instances" @instance-change="loadProjects" @reset="resetForm" />

    <ProjectSelector
      :projects="projects"
      :loading="projectsLoading"
      :keyword="projectKeyword"
      @search="onProjectSearch"
      @select="onProjectSelect"
    />

    <BranchSelector :rows="selectedProjects" :branch-options-map="branchOptionsMap" @load-branches="loadBranchesForProject" />

    <el-card>
      <div class="actions-row">
        <el-button type="primary" :loading="saving" @click="saveBlueprint">保存 Blueprint</el-button>
        <el-button :loading="importing" @click="importCurrentJson">导入当前 JSON</el-button>
        <el-button :loading="planning" @click="generatePlanByEditing">生成执行计划</el-button>
        <el-button :loading="validating" @click="validatePlanByEditing">执行前校验</el-button>
        <el-button type="success" :loading="creatingTask" @click="createTaskByEditing">创建 Runtime Task</el-button>
      </div>
    </el-card>

    <BlueprintPreview :json-text="blueprintJsonText" @copy="copyJson" />

    <RuntimePlanPreview :plan="runtimePlan" />
    <ValidationResultPanel :result="validationResult" />
    <RuntimeTaskList
      :rows="runtimeTasks"
      :loading="taskListLoading"
      @refresh="loadRuntimeTasks"
      @execute="executeTask"
      @view-detail="openTaskDetail"
    />

    <RuntimeTaskDetailDrawer
      v-model:visible="detailVisible"
      :task="currentTask"
      :events="currentTaskEvents"
      :logs="currentTaskLogs"
      @cleanup="cleanupTaskWorkspace"
    />

    <WorkspaceTable :rows="blueprints" @edit="editBlueprint" @delete="removeBlueprint" @export-json="exportJson" />
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { getBranches, getInstances, getProjects } from "../../api/gitlab";
import {
  cleanupRuntimeTask,
  createRuntimeTask,
  executeRuntimeTask,
  generateRuntimePlan,
  getRuntimeTaskDetail,
  getRuntimeTaskEvents,
  getRuntimeTaskLogs,
  getRuntimeTasks,
  validateRuntimePlan,
} from "../../api/runtime";
import {
  createBlueprint,
  deleteBlueprint,
  exportBlueprintJson,
  getBlueprintList,
  importBlueprintJson,
  updateBlueprint,
} from "../../api/workspace";
import BlueprintPreview from "./components/BlueprintPreview.vue";
import BranchSelector from "./components/BranchSelector.vue";
import ProjectSelector from "./components/ProjectSelector.vue";
import RuntimePlanPreview from "./components/RuntimePlanPreview.vue";
import RuntimeTaskDetailDrawer from "./components/RuntimeTaskDetailDrawer.vue";
import RuntimeTaskList from "./components/RuntimeTaskList.vue";
import ValidationResultPanel from "./components/ValidationResultPanel.vue";
import WorkspaceForm from "./components/WorkspaceForm.vue";
import WorkspaceTable from "./components/WorkspaceTable.vue";
import type {
  ApiEnvelope,
  GitlabInstance,
  GitlabProject,
  RuntimePlan,
  RuntimeTask,
  RuntimeTaskEvent,
  RuntimeTaskLog,
  RuntimeTaskSummary,
  RuntimeValidationResult,
  WorkspaceBlueprint,
  WorkspaceBlueprintJson,
  WorkspaceBlueprintProject,
} from "./types";

const instances = ref<GitlabInstance[]>([]);
const projects = ref<GitlabProject[]>([]);
const projectsLoading = ref(false);
const projectKeyword = ref("");

const blueprints = ref<WorkspaceBlueprint[]>([]);
const editingId = ref<number | null>(null);

const selectedProjects = ref<WorkspaceBlueprintProject[]>([]);
const branchOptionsMap = ref<Record<number, string[]>>({});

const saving = ref(false);
const importing = ref(false);
const planning = ref(false);
const validating = ref(false);
const creatingTask = ref(false);
const taskListLoading = ref(false);
const runtimePlan = ref<RuntimePlan | null>(null);
const validationResult = ref<RuntimeValidationResult | null>(null);
const runtimeTasks = ref<RuntimeTaskSummary[]>([]);
const currentTask = ref<RuntimeTask | null>(null);
const currentTaskEvents = ref<RuntimeTaskEvent[]>([]);
const currentTaskLogs = ref<RuntimeTaskLog[]>([]);
const detailVisible = ref(false);
const pollingTimer = ref<number | null>(null);

const form = reactive({
  name: "",
  description: "",
  gitInstanceId: null as number | null,
});

const blueprintJson = computed<WorkspaceBlueprintJson>(() => ({
  workspaceName: form.name,
  description: form.description,
  gitInstanceId: form.gitInstanceId || 0,
  projects: selectedProjects.value
    .sort((a, b) => a.order - b.order)
    .map((item) => ({
      projectId: item.projectId,
      name: item.projectName,
      branch: item.branch,
    })),
}));

const blueprintJsonText = computed(() => JSON.stringify(blueprintJson.value, null, 2));

async function loadInstances() {
  const response = await getInstances();
  instances.value = (response.data as ApiEnvelope<GitlabInstance[]>).data;
}

async function loadProjects() {
  if (!form.gitInstanceId) {
    projects.value = [];
    return;
  }

  projectsLoading.value = true;
  try {
    const response = await getProjects({
      instanceId: form.gitInstanceId,
      keyword: projectKeyword.value,
      page: 1,
      pageSize: 200,
    });
    const result = (response.data as ApiEnvelope<{ items: GitlabProject[] }>).data;
    projects.value = result.items;
  } catch {
    ElMessage.error("加载项目失败");
  } finally {
    projectsLoading.value = false;
  }
}

async function loadBlueprints() {
  const response = await getBlueprintList();
  blueprints.value = (response.data as ApiEnvelope<WorkspaceBlueprint[]>).data;
}

async function loadRuntimeTasks() {
  taskListLoading.value = true;
  try {
    const response = await getRuntimeTasks();
    runtimeTasks.value = (response.data as ApiEnvelope<RuntimeTaskSummary[]>).data;
  } catch {
    ElMessage.error("加载 Runtime Task 列表失败");
  } finally {
    taskListLoading.value = false;
  }
}

function onProjectSelect(rows: GitlabProject[]) {
  const previous = new Map(selectedProjects.value.map((item) => [item.projectId, item]));
  selectedProjects.value = rows.map((project, index) => {
    const old = previous.get(project.id);
    return {
      projectId: project.id,
      projectName: project.name,
      branch: old?.branch || project.defaultBranch || "master",
      order: index + 1,
      id: old?.id,
    };
  });
}

async function loadBranchesForProject(row: WorkspaceBlueprintProject) {
  if (!form.gitInstanceId) {
    return;
  }

  if (branchOptionsMap.value[row.projectId]?.length) {
    return;
  }

  try {
    const response = await getBranches({
      instanceId: form.gitInstanceId,
      projectId: row.projectId,
      page: 1,
      pageSize: 100,
    });
    const result = (response.data as ApiEnvelope<{ items: Array<{ name: string }> }>).data;
    branchOptionsMap.value[row.projectId] = result.items.map((item) => item.name);
  } catch {
    ElMessage.error(`加载分支失败: ${row.projectName}`);
  }
}

async function saveBlueprint() {
  if (!form.name || !form.gitInstanceId || selectedProjects.value.length === 0) {
    ElMessage.warning("请先填写名称、实例并选择项目");
    return;
  }

  saving.value = true;
  try {
    const payload = {
      name: form.name,
      description: form.description,
      gitInstanceId: form.gitInstanceId,
      projects: selectedProjects.value.map((item, index) => ({
        projectId: item.projectId,
        projectName: item.projectName,
        branch: item.branch,
        order: index + 1,
      })),
    };

    if (editingId.value) {
      await updateBlueprint({ id: editingId.value, ...payload });
      ElMessage.success("Blueprint 更新成功");
    } else {
      await createBlueprint(payload);
      ElMessage.success("Blueprint 创建成功");
    }

    resetForm();
    await loadBlueprints();
  } catch {
    ElMessage.error("保存 Blueprint 失败");
  } finally {
    saving.value = false;
  }
}

async function editBlueprint(row: WorkspaceBlueprint) {
  editingId.value = row.id;
  form.name = row.name;
  form.description = row.description;
  form.gitInstanceId = row.gitInstanceId;
  await loadProjects();
  selectedProjects.value = row.projects.map((item, index) => ({
    projectId: item.projectId,
    projectName: item.projectName,
    branch: item.branch,
    order: index + 1,
    id: item.id,
  }));
  runtimePlan.value = null;
  validationResult.value = null;
}

async function removeBlueprint(row: WorkspaceBlueprint) {
  try {
    await deleteBlueprint(row.id);
    ElMessage.success("Blueprint 删除成功");
    await loadBlueprints();
  } catch {
    ElMessage.error("Blueprint 删除失败");
  }
}

async function exportJson(row: WorkspaceBlueprint) {
  try {
    const response = await exportBlueprintJson(row.id);
    const data = (response.data as ApiEnvelope<WorkspaceBlueprintJson>).data;
    const jsonText = JSON.stringify(data, null, 2);
    copyToClipboard(jsonText);
    ElMessage.success("Blueprint JSON 已复制到剪贴板");
  } catch {
    ElMessage.error("导出失败");
  }
}

async function importCurrentJson() {
  importing.value = true;
  try {
    await importBlueprintJson(blueprintJson.value);
    ElMessage.success("导入成功");
    await loadBlueprints();
  } catch {
    ElMessage.error("导入失败，请检查 JSON 结构");
  } finally {
    importing.value = false;
  }
}

function copyJson() {
  copyToClipboard(blueprintJsonText.value);
  ElMessage.success("已复制 Blueprint JSON");
}

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
}

function resetForm() {
  editingId.value = null;
  form.name = "";
  form.description = "";
  form.gitInstanceId = null;
  selectedProjects.value = [];
  branchOptionsMap.value = {};
  projects.value = [];
  runtimePlan.value = null;
  validationResult.value = null;
}

async function generatePlanByEditing() {
  if (!editingId.value) {
    ElMessage.warning("请先选择一个已保存的 Blueprint 进行编辑");
    return;
  }

  planning.value = true;
  try {
    const response = await generateRuntimePlan({ blueprintId: editingId.value });
    runtimePlan.value = (response.data as ApiEnvelope<RuntimePlan>).data;
    ElMessage.success("Runtime Plan 生成成功");
  } catch {
    ElMessage.error("Runtime Plan 生成失败");
  } finally {
    planning.value = false;
  }
}


async function validatePlanByEditing() {
  if (!editingId.value) {
    ElMessage.warning("请先选择一个已保存的 Blueprint 进行编辑");
    return;
  }

  validating.value = true;
  try {
    const response = await validateRuntimePlan({ blueprintId: editingId.value });
    validationResult.value = (response.data as ApiEnvelope<RuntimeValidationResult>).data;
    if (validationResult.value.valid) {
      ElMessage.success("Validation 通过");
    } else {
      ElMessage.warning("Validation 未通过，请查看结果面板");
    }
  } catch {
    ElMessage.error("Validation 失败");
  } finally {
    validating.value = false;
  }
}

async function createTaskByEditing() {
  if (!editingId.value) {
    ElMessage.warning("请先选择一个已保存的 Blueprint 进行编辑");
    return;
  }

  creatingTask.value = true;
  try {
    const response = await createRuntimeTask({ blueprintId: editingId.value });
    const result = (response.data as ApiEnvelope<{ taskId: number; status: string }>).data;
    ElMessage.success(`Task ${result.taskId} 已创建，状态: ${result.status}`);
    await loadRuntimeTasks();
  } catch {
    ElMessage.error("创建 Runtime Task 失败");
  } finally {
    creatingTask.value = false;
  }
}

function isTerminalStatus(status: RuntimeTask["status"]): boolean {
  return ["success", "failed", "cancelled"].includes(status);
}

async function refreshCurrentTask(taskId: number) {
  const [detailResponse, eventsResponse, logsResponse] = await Promise.all([
    getRuntimeTaskDetail(taskId),
    getRuntimeTaskEvents(taskId),
    getRuntimeTaskLogs(taskId),
  ]);

  currentTask.value = (detailResponse.data as ApiEnvelope<RuntimeTask>).data;
  currentTaskEvents.value = (eventsResponse.data as ApiEnvelope<RuntimeTaskEvent[]>).data;
  currentTaskLogs.value = (logsResponse.data as ApiEnvelope<RuntimeTaskLog[]>).data;
}

function stopTaskPolling() {
  if (pollingTimer.value !== null) {
    window.clearInterval(pollingTimer.value);
    pollingTimer.value = null;
  }
}

function startTaskPolling(taskId: number) {
  stopTaskPolling();
  pollingTimer.value = window.setInterval(async () => {
    if (!detailVisible.value) {
      stopTaskPolling();
      return;
    }

    try {
      await refreshCurrentTask(taskId);
      if (currentTask.value && isTerminalStatus(currentTask.value.status)) {
        stopTaskPolling();
      }
      await loadRuntimeTasks();
    } catch {
      stopTaskPolling();
    }
  }, 1500);
}

async function openTaskDetail(row: RuntimeTaskSummary) {
  try {
    await refreshCurrentTask(row.id);
    detailVisible.value = true;

    if (currentTask.value && !isTerminalStatus(currentTask.value.status)) {
      startTaskPolling(row.id);
    }
  } catch {
    ElMessage.error("加载 Task 详情失败");
  }
}

async function executeTask(row: RuntimeTaskSummary) {
  if (detailVisible.value && currentTask.value?.id === row.id) {
    startTaskPolling(row.id);
  }

  try {
    await executeRuntimeTask(row.id);
    ElMessage.success(`Task ${row.id} 执行已触发`);
    await loadRuntimeTasks();

    if (detailVisible.value && currentTask.value?.id === row.id) {
      await refreshCurrentTask(row.id);
      if (currentTask.value && !isTerminalStatus(currentTask.value.status)) {
        startTaskPolling(row.id);
      }
    }
  } catch {
    ElMessage.error(`执行 Task ${row.id} 失败`);
    stopTaskPolling();
    await loadRuntimeTasks();
  }
}

async function cleanupTaskWorkspace(task: RuntimeTask) {
  try {
    await cleanupRuntimeTask(task.id);
    ElMessage.success(`Task ${task.id} Workspace 清理成功`);
    await loadRuntimeTasks();
    await refreshCurrentTask(task.id);
  } catch {
    ElMessage.error(`Task ${task.id} Workspace 清理失败`);
  }
}

async function onProjectSearch(keyword: string) {
  projectKeyword.value = keyword;
  await loadProjects();
}

onMounted(async () => {
  await loadInstances();
  await loadBlueprints();
  await loadRuntimeTasks();
});

watch(detailVisible, (visible) => {
  if (!visible) {
    stopTaskPolling();
  }
});

onBeforeUnmount(() => {
  stopTaskPolling();
});
</script>

<style scoped>
.workspace-page {
  display: grid;
  gap: 16px;
}

.actions-row {
  display: flex;
  gap: 10px;
}
</style>
