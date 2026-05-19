<template>
  <el-card>
    <template #header>
      <span>WorkspaceTable</span>
    </template>

    <el-table :data="rows" border stripe row-key="id" empty-text="暂无 Blueprint">
      <el-table-column prop="name" label="名称" min-width="140" />
      <el-table-column prop="description" label="描述" min-width="180" />
      <el-table-column prop="gitInstanceId" label="实例ID" width="90" />
      <el-table-column label="项目数" width="90">
        <template #default="{ row }">{{ row.projects.length }}</template>
      </el-table-column>
      <el-table-column label="操作" width="260" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="$emit('edit', row)">编辑</el-button>
          <el-button size="small" @click="$emit('export-json', row)">导出JSON</el-button>
          <el-popconfirm title="确认删除 Blueprint?" @confirm="$emit('delete', row)">
            <template #reference>
              <el-button size="small" type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import type { WorkspaceBlueprint } from "../types";

defineProps<{
  rows: WorkspaceBlueprint[];
}>();

defineEmits<{
  (event: "edit", row: WorkspaceBlueprint): void;
  (event: "delete", row: WorkspaceBlueprint): void;
  (event: "export-json", row: WorkspaceBlueprint): void;
}>();
</script>
