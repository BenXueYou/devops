<template>
  <el-drawer
    :model-value="visible"
    title="Runtime Task Detail"
    size="60%"
    @update:model-value="$emit('update:visible', $event)"
  >
    <template v-if="task">
      <div class="meta-block">
        <el-tag type="info">Task ID: {{ task.id }}</el-tag>
        <RuntimeStatusBadge :status="task.status" />
        <el-tag type="warning">Workspace Status: {{ task.workspaceStatus }}</el-tag>
        <el-tag type="info">Workspace: {{ task.workspaceName }}</el-tag>
      </div>

      <el-card class="workspace-root-card" shadow="never">
        <div class="workspace-root-row">
          <strong>Workspace Root:</strong>
          <span>{{ task.plan.rootDir }}</span>
        </div>
        <el-button
          size="small"
          type="danger"
          plain
          :disabled="task.workspaceStatus === 'cleaned' || task.status === 'running'"
          @click="$emit('cleanup', task)"
        >
          Cleanup Workspace
        </el-button>
      </el-card>

      <el-card class="progress-card" shadow="never">
        <RuntimeProgressStepper :current-progress="task.progress" />
        <p class="progress-message">{{ task.progressMessage || "等待执行" }}</p>
      </el-card>

      <el-tabs v-model="activeTab">
        <el-tab-pane label="Plan" name="plan">
          <pre class="json-box">{{ JSON.stringify(task.plan, null, 2) }}</pre>
        </el-tab-pane>
        <el-tab-pane label="Validation" name="validation">
          <pre class="json-box">{{ JSON.stringify(task.validation, null, 2) }}</pre>
        </el-tab-pane>
        <el-tab-pane label="Events" name="events">
          <RuntimeTaskEventTimeline :events="events" />
        </el-tab-pane>
        <el-tab-pane label="Logs" name="logs">
          <div v-if="logs.length" class="logs-block">
            <div v-for="item in logs" :key="item.id" class="log-line">
              <el-tag v-if="item.progress" type="warning" size="small">{{ item.progress }}</el-tag>
              <el-tag :type="item.level === 'ERROR' ? 'danger' : item.level === 'WARN' ? 'warning' : 'info'" size="small">
                {{ item.level }}
              </el-tag>
              <span class="log-time">{{ item.createdAt }}</span>
              <span class="log-message">{{ item.message }}</span>
            </div>
          </div>
          <el-empty v-else description="暂无执行日志" />
        </el-tab-pane>
      </el-tabs>
    </template>

    <el-empty v-else description="请选择任务" />
  </el-drawer>
</template>

<script setup lang="ts">
import { ref } from "vue";
import RuntimeProgressStepper from "./RuntimeProgressStepper.vue";
import RuntimeStatusBadge from "./RuntimeStatusBadge.vue";
import RuntimeTaskEventTimeline from "./RuntimeTaskEventTimeline.vue";
import type { RuntimeTask, RuntimeTaskEvent, RuntimeTaskLog } from "../types";

const activeTab = ref("events");

defineProps<{
  visible: boolean;
  task: RuntimeTask | null;
  events: RuntimeTaskEvent[];
  logs: RuntimeTaskLog[];
}>();

defineEmits<{
  (event: "update:visible", visible: boolean): void;
  (event: "cleanup", task: RuntimeTask): void;
}>();
</script>

<style scoped>
.meta-block {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.json-box {
  margin: 0;
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  max-height: 280px;
  overflow: auto;
}

.progress-card {
  margin-bottom: 12px;
}

.workspace-root-card {
  margin-bottom: 12px;
}

.workspace-root-row {
  margin-bottom: 8px;
  display: flex;
  gap: 8px;
  align-items: center;
  word-break: break-all;
}

.progress-message {
  margin: 8px 0 0;
  color: #475569;
  font-size: 13px;
}

.logs-block {
  display: grid;
  gap: 8px;
  max-height: 320px;
  overflow: auto;
}

.log-line {
  display: grid;
  grid-template-columns: auto auto auto 1fr;
  gap: 8px;
  align-items: center;
  padding: 8px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
}

.log-time {
  color: #64748b;
  font-size: 12px;
}

.log-message {
  font-size: 13px;
  color: #0f172a;
  word-break: break-all;
}
</style>
