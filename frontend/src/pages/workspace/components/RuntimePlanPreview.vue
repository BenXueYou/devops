<template>
  <el-card>
    <template #header>
      <div class="header-row">
        <span>Runtime Plan Preview</span>
      </div>
    </template>

    <template v-if="plan">
      <div class="meta-row">
        <el-tag type="info">Workspace: {{ plan.workspaceName }}</el-tag>
        <el-tag type="success">RootDir: {{ plan.rootDir }}</el-tag>
      </div>

      <el-table :data="plan.actions" border stripe row-key="targetDir" empty-text="暂无计划动作">
        <el-table-column prop="projectName" label="项目" min-width="180" />
        <el-table-column prop="branch" label="分支" min-width="140" />
        <el-table-column prop="targetDir" label="目标目录" min-width="200" />
        <el-table-column prop="type" label="动作类型" width="120" />
      </el-table>
    </template>

    <el-empty v-else description="选择 Blueprint 后生成执行计划" />
  </el-card>
</template>

<script setup lang="ts">
import type { RuntimePlan } from "../types";

defineProps<{
  plan: RuntimePlan | null;
}>();
</script>

<style scoped>
.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.meta-row {
  margin-bottom: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>