<template>
  <el-card>
    <template #header>
      <span>BranchSelector</span>
    </template>

    <el-table :data="rows" border stripe row-key="projectId" empty-text="请先选择项目">
      <el-table-column prop="projectName" label="项目" min-width="180" />
      <el-table-column label="分支" min-width="220">
        <template #default="{ row }">
          <el-select v-model="row.branch" filterable placeholder="请选择分支" style="width: 100%" @focus="$emit('load-branches', row)">
            <el-option v-for="item in (branchOptionsMap[row.projectId] || [])" :key="item" :label="item" :value="item" />
          </el-select>
        </template>
      </el-table-column>
      <el-table-column prop="order" label="顺序" width="80" />
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import type { WorkspaceBlueprintProject } from "../types";

defineProps<{
  rows: WorkspaceBlueprintProject[];
  branchOptionsMap: Record<number, string[]>;
}>();

defineEmits<{
  (event: "load-branches", row: WorkspaceBlueprintProject): void;
}>();
</script>
