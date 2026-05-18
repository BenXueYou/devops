<template>
  <el-card class="panel-card">
    <template #header>
      <div class="panel-header">
        <span>GitLab Instances</span>
        <el-button type="primary" size="small" @click="$emit('create')">新增实例</el-button>
      </div>
    </template>

    <el-table :data="instances" row-key="id" size="small" border>
      <el-table-column prop="name" label="名称" min-width="120" />
      <el-table-column prop="url" label="地址" min-width="180" />
      <el-table-column label="操作" width="220">
        <template #default="{ row }">
          <el-button link type="primary" @click="$emit('select', row)">使用</el-button>
          <el-button link @click="$emit('test', row)">测试</el-button>
          <el-button link @click="$emit('edit', row)">编辑</el-button>
          <el-popconfirm title="确认删除实例？" @confirm="$emit('delete', row)">
            <template #reference>
              <el-button link type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>

    <div class="active-tip" v-if="activeInstanceId">
      当前实例 ID: {{ activeInstanceId }}
    </div>
  </el-card>
</template>

<script setup lang="ts">
import type { GitlabInstance } from "../types";

defineProps<{
  instances: GitlabInstance[];
  activeInstanceId: number | null;
}>();

defineEmits<{
  (event: "create"): void;
  (event: "edit", row: GitlabInstance): void;
  (event: "delete", row: GitlabInstance): void;
  (event: "test", row: GitlabInstance): void;
  (event: "select", row: GitlabInstance): void;
}>();
</script>

<style scoped>
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.active-tip {
  margin-top: 10px;
  color: #475569;
  font-size: 12px;
}
</style>
