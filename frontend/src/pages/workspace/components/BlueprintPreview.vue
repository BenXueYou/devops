<template>
  <el-card>
    <template #header>
      <div class="header-row">
        <span>BlueprintPreview</span>
        <el-button size="small" @click="$emit('copy')">复制 JSON</el-button>
      </div>
    </template>
    <pre class="json-block">{{ jsonText }}</pre>
  </el-card>
</template>

<script setup lang="ts">
defineProps<{
  jsonText: string;
}>();

defineEmits<{
  (event: "copy"): void;
}>();
</script>

<style scoped>
.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.json-block {
  margin: 0;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px;
  background: #f8fafc;
  max-height: 280px;
  overflow: auto;
}
</style>
