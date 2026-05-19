<template>
  <el-card class="page-card" v-loading="loading">
    <template #header>
      <div class="card-header">
        <span>Runtime Task Detail</span>
        <el-button @click="router.push('/workspace/runtime/tasks')">返回任务列表</el-button>
      </div>
    </template>

    <el-descriptions v-if="runtimeStore.currentTask" border :column="2">
      <el-descriptions-item label="Task ID">{{ runtimeStore.currentTask.taskId }}</el-descriptions-item>
      <el-descriptions-item label="Workspace">{{ runtimeStore.currentTask.workspaceName }}</el-descriptions-item>
      <el-descriptions-item label="Status">{{ runtimeStore.currentTask.status }}</el-descriptions-item>
      <el-descriptions-item label="Created At">{{ runtimeStore.currentTask.createdAt }}</el-descriptions-item>
    </el-descriptions>

    <el-divider>Progress Timeline</el-divider>

    <el-timeline>
      <el-timeline-item
        v-for="item in runtimeStore.timeline"
        :key="item.id"
        :type="item.type"
        :timestamp="item.timestamp"
      >
        {{ item.title }}
      </el-timeline-item>
    </el-timeline>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useRuntimeStore } from "@/stores/runtime";
import { useAsyncState } from "@/hooks/useAsyncState";

const route = useRoute();
const router = useRouter();
const runtimeStore = useRuntimeStore();
const { loading, run } = useAsyncState();

onMounted(async () => {
  await run(async () => {
    await runtimeStore.fetchTaskDetail(String(route.params.id || ""));
  });
});
</script>

<style scoped lang="scss">
.card-header {
  display: flex;
  justify-content: space-between;
}
</style>
