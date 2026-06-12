<template>
  <el-card v-loading="loading" class="detail-card">
    <template #header>
      <div class="detail-header">
        <span>打包详情</span>
        <el-space v-if="task">
          <el-button :loading="refreshing" @click="$emit('refresh', task.id)">刷新</el-button>
          <el-button type="primary" @click="$emit('rebuild', task.id)">重新打包</el-button>
          <el-button @click="$emit('back')">返回</el-button>
        </el-space>
      </div>
    </template>

    <template v-if="task">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="任务ID">{{ task.id }}</el-descriptions-item>
        <el-descriptions-item label="任务名称">{{ task.taskName || task.productName }}</el-descriptions-item>
        <el-descriptions-item label="版本">{{ task.version || "-" }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="taskStatusTag(task.status)">{{ taskStatusText(task.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ formatDate(task.createdAt) }}</el-descriptions-item>
        <el-descriptions-item label="完成时间">{{ formatDate(task.finishedAt) }}</el-descriptions-item>
        <el-descriptions-item label="描述" :span="2">{{ task.description || "-" }}</el-descriptions-item>
      </el-descriptions>

      <el-table class="detail-table" :data="task.projects" border size="small">
        <el-table-column prop="projectName" label="仓库" min-width="160" />
        <el-table-column prop="pathWithNamespace" label="路径" min-width="220" />
        <el-table-column prop="ref" label="分支" width="140" />
        <el-table-column label="Pipeline" width="120">
          <template #default="{ row }">
            <el-link v-if="row.webUrl" :href="row.webUrl" target="_blank" type="primary">#{{ row.pipelineId }}</el-link>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="pipelineStatusTag(row.status)">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="errorMessage" label="错误" min-width="220" show-overflow-tooltip />
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <el-button
              text
              size="small"
              type="primary"
              :loading="retryingProjectId === row.id"
              @click="$emit('retry-project', task.id, row.id)"
            >
              重试
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </template>
    <el-empty v-else-if="!loading" description="未找到打包任务" />
  </el-card>
</template>

<script setup lang="ts">
import type { CiBuildTask } from "@/api/gitlab";
import { formatDate, pipelineStatusTag, taskStatusTag, taskStatusText } from "../status";

defineProps<{
  task: CiBuildTask | null;
  loading?: boolean;
  refreshing: boolean;
  retryingProjectId: number | null;
}>();

defineEmits<{
  refresh: [id: number];
  rebuild: [id: number];
  back: [];
  "retry-project": [taskId: number, projectRowId: number];
}>();
</script>

<style scoped lang="scss">
.detail-card {
  margin-top: 14px;
}

.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.detail-table {
  margin-top: 14px;
}
</style>
