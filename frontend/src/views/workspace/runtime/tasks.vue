<template>
  <el-card class="page-card" v-loading="loading">
    <template #header>
      <div class="card-header">
        <span>操作记录</span>
        <el-button @click="refresh">刷新</el-button>
      </div>
    </template>

    <el-table :data="runtimeStore.tasks" stripe>
      <el-table-column prop="taskId" label="Task ID" width="140" />
      <el-table-column prop="workspaceName" label="Workspace" min-width="180" />
      <el-table-column label="Status" width="120">
        <template #default="scope">
          <el-tag :type="taskTagType(scope.row.status)">{{ scope.row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="Progress" min-width="180">
        <template #default="scope">
          <el-progress :percentage="scope.row.progress" :status="progressStatus(scope.row.status)" />
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="Created At" width="160" />
      <el-table-column label="操作" width="280" fixed="right">
        <template #default="scope">
          <el-space>
            <el-button text size="small" @click="openDrawer(scope.row.taskId)">详情</el-button>
            <el-button text size="small" @click="openLogs(scope.row.taskId)">日志</el-button>
             <el-button text size="small" @click="retryTask(scope.row.taskId)">重试</el-button>
             <el-button text size="small" type="warning" @click="cleanupTask(scope.row.taskId)">清理</el-button>
             <el-button text size="small" type="danger" @click="deleteTask(scope.row.taskId)">删除</el-button>
          </el-space>
        </template>
      </el-table-column>
    </el-table>
  </el-card>

  <el-drawer v-model="drawerVisible" title="Task Detail Drawer" size="40%">
    <div v-if="runtimeStore.currentTask">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="Task ID">{{ runtimeStore.currentTask.taskId }}</el-descriptions-item>
        <el-descriptions-item label="Workspace">{{ runtimeStore.currentTask.workspaceName }}</el-descriptions-item>
        <el-descriptions-item label="Status">{{ runtimeStore.currentTask.status }}</el-descriptions-item>
      </el-descriptions>

      <el-timeline style="margin-top: 14px">
        <el-timeline-item
          v-for="item in runtimeStore.timeline"
          :key="item.id"
          :type="item.type"
          :timestamp="item.timestamp"
        >
          {{ item.title }}
        </el-timeline-item>
      </el-timeline>
    </div>
  </el-drawer>

  <el-dialog v-model="logDialogVisible" title="Log Dialog" width="60%">
    <div class="log-box">
      <div v-for="(line, idx) in runtimeStore.logs" :key="idx" class="log-line">{{ line }}</div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { useRuntimeStore } from "@/stores/runtime";
import { useAsyncState } from "@/hooks/useAsyncState";
import type { RuntimeStatus } from "@/types/runtime";

const runtimeStore = useRuntimeStore();
const { loading, run } = useAsyncState();
const drawerVisible = ref(false);
const logDialogVisible = ref(false);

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

async function refresh() {
  await run(async () => {
    await runtimeStore.fetchTasks();
  });
}

async function openDrawer(taskId: string) {
  await runtimeStore.fetchTaskDetail(taskId);
  drawerVisible.value = true;
}

async function openLogs(taskId: string) {
  await runtimeStore.fetchTaskDetail(taskId);
  logDialogVisible.value = true;
}

async function retryTask(taskId: string) {
  const result = await run(async () => {
    await runtimeStore.retryTask(taskId);
    return true;
  });

  if (!result) {
    return;
  }

  ElMessage.success("任务已重新执行");
}

async function cleanupTask(taskId: string) {
  try {
    await ElMessageBox.confirm("将清理该任务的运行目录，是否继续？", "清理任务", {
      type: "warning",
      confirmButtonText: "清理",
      cancelButtonText: "取消",
    });
  } catch {
    return;
  }

  const result = await run(async () => {
    await runtimeStore.cleanupTask(taskId);
    return true;
  });

  if (!result) {
    return;
  }

  ElMessage.success("任务目录已清理");
}

async function deleteTask(taskId: string) {
  try {
    await ElMessageBox.confirm("将删除该任务记录（日志/事件会一并删除），是否继续？", "删除任务记录", {
      type: "warning",
      confirmButtonText: "删除",
      cancelButtonText: "取消",
      confirmButtonClass: "el-button--danger",
    });
  } catch {
    return;
  }

  const result = await run(async () => {
    await runtimeStore.removeTask(taskId);
    return true;
  });

  if (!result) {
    return;
  }

  if (runtimeStore.currentTask?.taskId === taskId) {
    drawerVisible.value = false;
    logDialogVisible.value = false;
    runtimeStore.currentTask = null;
    runtimeStore.timeline = [];
    runtimeStore.logs = [];
  }

  ElMessage.success("任务记录已删除");
}

onMounted(refresh);
</script>

<style scoped lang="scss">
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.log-box {
  max-height: 360px;
  overflow: auto;
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 6px;
  padding: 10px;
}

.log-line {
  font-family: "Consolas", monospace;
  margin-bottom: 6px;
}
</style>
