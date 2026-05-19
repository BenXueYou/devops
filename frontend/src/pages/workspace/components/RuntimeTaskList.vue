<template>
  <el-card>
    <template #header>
      <div class="header-row">
        <span>Runtime Tasks</span>
        <el-button size="small" :loading="loading" @click="$emit('refresh')">刷新</el-button>
      </div>
    </template>

    <el-table :data="rows" border stripe row-key="id" empty-text="暂无 Runtime Task" v-loading="loading">
      <el-table-column prop="id" label="Task ID" width="100" />
      <el-table-column prop="workspaceName" label="Workspace" min-width="180" />
      <el-table-column label="Status" width="130">
        <template #default="{ row }">
          <RuntimeStatusBadge :status="row.status" />
        </template>
      </el-table-column>
      <el-table-column label="Progress" min-width="220">
        <template #default="{ row }">
          <div class="progress-col">
            <el-tag size="small" type="warning">{{ row.progress }}</el-tag>
            <span class="progress-message">{{ row.progressMessage || "-" }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="Workspace" width="130">
        <template #default="{ row }">
          <el-tag size="small" type="info">{{ row.workspaceStatus }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="Time" min-width="180" />
      <el-table-column label="操作" width="120">
        <template #default="{ row }">
          <el-space>
            <el-button
              size="small"
              type="success"
              :disabled="!['validated', 'failed', 'cancelled', 'success'].includes(row.status)"
              @click="$emit('execute', row)"
            >
              Execute
            </el-button>
            <el-button size="small" @click="$emit('view-detail', row)">详情</el-button>
          </el-space>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import RuntimeStatusBadge from "./RuntimeStatusBadge.vue";
import type { RuntimeTaskSummary } from "../types";

defineProps<{
  rows: RuntimeTaskSummary[];
  loading: boolean;
}>();

defineEmits<{
  (event: "refresh"): void;
  (event: "execute", row: RuntimeTaskSummary): void;
  (event: "view-detail", row: RuntimeTaskSummary): void;
}>();

</script>

<style scoped>
.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.progress-col {
  display: flex;
  align-items: center;
  gap: 8px;
}

.progress-message {
  color: #475569;
  font-size: 12px;
}
</style>
