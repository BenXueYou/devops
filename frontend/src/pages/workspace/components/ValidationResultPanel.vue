<template>
  <el-card>
    <template #header>
      <div class="header-row">
        <span>Validation Result</span>
        <el-tag :type="result?.valid ? 'success' : 'danger'" v-if="result">
          {{ result.valid ? "VALID" : "INVALID" }}
        </el-tag>
      </div>
    </template>

    <el-empty v-if="!rows.length" description="尚未执行 Dry Run Validation" />

    <el-table v-else :data="rows" border stripe row-key="id">
      <el-table-column prop="level" label="类型" width="120">
        <template #default="{ row }">
          <el-tag :type="tagType(row.level)">{{ row.level }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="message" label="内容" min-width="320" />
      <el-table-column prop="code" label="Code" min-width="180" />
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { RuntimeValidationIssue, RuntimeValidationResult } from "../types";

const props = defineProps<{
  result: RuntimeValidationResult | null;
}>();

const rows = computed(() => {
  if (!props.result) {
    return [];
  }

  const merged = [...props.result.errors, ...props.result.warnings, ...props.result.infos];
  return merged.map((item, index) => ({
    id: `${item.level}-${item.code}-${index}`,
    ...item,
  }));
});

function tagType(level: RuntimeValidationIssue["level"]) {
  if (level === "ERROR") {
    return "danger";
  }

  if (level === "WARNING") {
    return "warning";
  }

  return "info";
}
</script>

<style scoped>
.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>