<template>
  <div class="ci-detail-page">
    <CiBuildTaskDetail
      :task="task"
      :loading="loading"
      :refreshing="refreshing"
      :retrying-project-id="retryingProjectId"
      @refresh="refreshTask"
      @rebuild="rebuildTask"
      @back="router.push({ name: 'GitlabCiBuild' })"
      @retry-project="retryProject"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  getCiBuildTask,
  rebuildCiBuildTask,
  refreshCiBuildTask,
  retryCiBuildProject,
  type CiBuildTask,
} from "@/api/gitlab";
import { unwrapApiData } from "@/api/http";
import CiBuildTaskDetail from "./components/CiBuildTaskDetail.vue";

const route = useRoute();
const router = useRouter();
const task = ref<CiBuildTask | null>(null);
const loading = ref(false);
const refreshing = ref(false);
const retryingProjectId = ref<number | null>(null);

const taskId = computed(() => Number(route.params.id));

async function loadTask() {
  if (!Number.isFinite(taskId.value)) {
    ElMessage.error("任务ID无效");
    await router.push({ name: "GitlabCiBuild" });
    return;
  }

  loading.value = true;
  try {
    const response = await getCiBuildTask(taskId.value);
    task.value = unwrapApiData(response.data);
  } finally {
    loading.value = false;
  }
}

async function refreshTask(id: number) {
  refreshing.value = true;
  try {
    const response = await refreshCiBuildTask(id);
    task.value = unwrapApiData(response.data);
    ElMessage.success("状态已刷新");
  } finally {
    refreshing.value = false;
  }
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
  const nextTask = unwrapApiData(response.data);
  task.value = nextTask;
  await router.replace({ name: "GitlabCiBuildDetail", params: { id: nextTask.id } });
  ElMessage.success("已重新触发打包");
}

async function retryProject(currentTaskId: number, projectRowId: number) {
  try {
    await ElMessageBox.confirm("将按当前仓库和分支重新触发该子仓库流水线，是否继续？", "重试子仓库", {
      type: "warning",
      confirmButtonText: "重试",
      cancelButtonText: "取消",
    });
  } catch {
    return;
  }

  retryingProjectId.value = projectRowId;
  try {
    const response = await retryCiBuildProject(currentTaskId, projectRowId);
    task.value = unwrapApiData(response.data);
    ElMessage.success("已重新触发子仓库流水线");
  } finally {
    retryingProjectId.value = null;
  }
}

watch(() => route.params.id, loadTask);

onMounted(loadTask);
</script>

<style scoped lang="scss">
.ci-detail-page {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
</style>
