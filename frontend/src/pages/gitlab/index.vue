<template>
  <section class="git-page">
    <InstancePanel
      :instances="instances"
      :active-instance-id="activeInstanceId"
      @create="openCreate"
      @edit="openEdit"
      @delete="handleDelete"
      @test="handleTest"
      @select="handleSelectInstance"
    />

    <ProjectTable
      :loading="projectsLoading"
      :keyword="projectKeyword"
      :result="projectsResult"
      @search="handleProjectSearch"
      @show-branches="openBranches"
      @change-page="handleProjectPageChange"
      @change-size="handleProjectSizeChange"
    />

    <BranchDrawer
      :visible="branchDrawerVisible"
      :loading="branchesLoading"
      :keyword="branchKeyword"
      :project-name="activeProjectName"
      :result="branchesResult"
      @close="branchDrawerVisible = false"
      @search="handleBranchSearch"
      @change-page="handleBranchPageChange"
      @change-size="handleBranchSizeChange"
    />

    <InstanceDialog
      :visible="dialogVisible"
      :mode="dialogMode"
      :row="editingRow"
      :submitting="dialogSubmitting"
      @close="dialogVisible = false"
      @submit="handleDialogSubmit"
    />
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import {
  createInstance,
  deleteInstance,
  getBranches,
  getInstances,
  getProjects,
  testInstanceConnection,
  updateInstance,
} from "../../api/gitlab";
import BranchDrawer from "./components/BranchDrawer.vue";
import InstanceDialog from "./components/InstanceDialog.vue";
import InstancePanel from "./components/InstancePanel.vue";
import ProjectTable from "./components/ProjectTable.vue";
import type { ApiEnvelope, GitlabBranch, GitlabInstance, GitlabProject, PagedResult } from "./types";

const instances = ref<GitlabInstance[]>([]);
const activeInstanceId = ref<number | null>(null);

const dialogVisible = ref(false);
const dialogMode = ref<"create" | "edit">("create");
const dialogSubmitting = ref(false);
const editingRow = ref<GitlabInstance | null>(null);

const projectsLoading = ref(false);
const projectKeyword = ref("");
const projectsResult = ref<PagedResult<GitlabProject>>({
  items: [],
  page: 1,
  pageSize: 20,
  total: 0,
});

const branchDrawerVisible = ref(false);
const branchesLoading = ref(false);
const activeProjectId = ref<number | null>(null);
const activeProjectName = ref("");
const branchKeyword = ref("");
const branchesResult = ref<PagedResult<GitlabBranch>>({
  items: [],
  page: 1,
  pageSize: 20,
  total: 0,
});

async function fetchInstances() {
  try {
    const response = await getInstances();
    instances.value = (response.data as ApiEnvelope<GitlabInstance[]>).data;

    if (!activeInstanceId.value && instances.value.length > 0) {
      activeInstanceId.value = instances.value[0].id;
      await fetchProjects();
    }
  } catch {
    ElMessage.error("加载实例失败");
  }
}

async function fetchProjects() {
  if (!activeInstanceId.value) {
    projectsResult.value = { items: [], page: 1, pageSize: 20, total: 0 };
    return;
  }

  projectsLoading.value = true;
  try {
    const response = await getProjects({
      instanceId: activeInstanceId.value,
      keyword: projectKeyword.value,
      page: projectsResult.value.page,
      pageSize: projectsResult.value.pageSize,
    });
    projectsResult.value = (response.data as ApiEnvelope<PagedResult<GitlabProject>>).data;
  } catch {
    ElMessage.error("加载项目失败");
  } finally {
    projectsLoading.value = false;
  }
}

async function fetchBranches() {
  if (!activeInstanceId.value || !activeProjectId.value) {
    return;
  }

  branchesLoading.value = true;
  try {
    const response = await getBranches({
      instanceId: activeInstanceId.value,
      projectId: activeProjectId.value,
      keyword: branchKeyword.value,
      page: branchesResult.value.page,
      pageSize: branchesResult.value.pageSize,
    });
    branchesResult.value = (response.data as ApiEnvelope<PagedResult<GitlabBranch>>).data;
  } catch {
    ElMessage.error("加载分支失败");
  } finally {
    branchesLoading.value = false;
  }
}

function openCreate() {
  dialogMode.value = "create";
  editingRow.value = null;
  dialogVisible.value = true;
}

function openEdit(row: GitlabInstance) {
  dialogMode.value = "edit";
  editingRow.value = row;
  dialogVisible.value = true;
}

async function handleDialogSubmit(payload: { id?: number; name: string; url: string; token: string }) {
  dialogSubmitting.value = true;
  try {
    if (dialogMode.value === "create") {
      await createInstance(payload);
      ElMessage.success("实例创建成功");
    } else {
      await updateInstance({
        id: payload.id as number,
        name: payload.name,
        url: payload.url,
        token: payload.token,
      });
      ElMessage.success("实例更新成功");
    }
    dialogVisible.value = false;
    await fetchInstances();
  } catch {
    ElMessage.error(dialogMode.value === "create" ? "实例创建失败" : "实例更新失败");
  } finally {
    dialogSubmitting.value = false;
  }
}

async function handleDelete(row: GitlabInstance) {
  try {
    await deleteInstance(row.id);
    ElMessage.success("实例删除成功");
    if (activeInstanceId.value === row.id) {
      activeInstanceId.value = instances.value.length > 1 ? instances.value.find((item) => item.id !== row.id)?.id || null : null;
    }
    await fetchInstances();
    await fetchProjects();
  } catch {
    ElMessage.error("实例删除失败");
  }
}

async function handleTest(row: GitlabInstance) {
  try {
    const response = await testInstanceConnection(row.id);
    const result = (response.data as ApiEnvelope<{ ok: boolean; message: string }>).data;
    if (result.ok) {
      ElMessage.success(result.message);
    } else {
      ElMessage.warning(result.message);
    }
  } catch {
    ElMessage.error("连接测试失败");
  }
}

async function handleSelectInstance(row: GitlabInstance) {
  activeInstanceId.value = row.id;
  projectsResult.value.page = 1;
  await fetchProjects();
}

async function handleProjectSearch(keyword: string) {
  projectKeyword.value = keyword;
  projectsResult.value.page = 1;
  await fetchProjects();
}

async function handleProjectPageChange(page: number) {
  projectsResult.value.page = page;
  await fetchProjects();
}

async function handleProjectSizeChange(size: number) {
  projectsResult.value.pageSize = size;
  projectsResult.value.page = 1;
  await fetchProjects();
}

async function openBranches(row: GitlabProject) {
  activeProjectId.value = row.id;
  activeProjectName.value = row.name;
  branchesResult.value.page = 1;
  branchKeyword.value = "";
  branchDrawerVisible.value = true;
  await fetchBranches();
}

async function handleBranchSearch(keyword: string) {
  branchKeyword.value = keyword;
  branchesResult.value.page = 1;
  await fetchBranches();
}

async function handleBranchPageChange(page: number) {
  branchesResult.value.page = page;
  await fetchBranches();
}

async function handleBranchSizeChange(size: number) {
  branchesResult.value.pageSize = size;
  branchesResult.value.page = 1;
  await fetchBranches();
}

onMounted(async () => {
  await fetchInstances();
});
</script>

<style scoped>
.git-page {
  display: grid;
  gap: 16px;
}
</style>
