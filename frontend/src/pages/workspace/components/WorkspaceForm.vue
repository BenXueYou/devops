<template>
  <el-card>
    <template #header>
      <div class="header-row">
        <span>WorkspaceForm</span>
        <el-button @click="$emit('reset')">重置</el-button>
      </div>
    </template>

    <el-form :model="model" label-width="120px">
      <el-form-item label="Workspace 名称">
        <el-input v-model="model.name" placeholder="例如 basic-dev" />
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="model.description" type="textarea" :rows="2" />
      </el-form-item>
      <el-form-item label="GitLab 实例">
        <el-select v-model="model.gitInstanceId" placeholder="请选择实例" style="width: 100%" @change="$emit('instance-change')">
          <el-option v-for="item in instances" :key="item.id" :label="`${item.name} (${item.url})`" :value="item.id" />
        </el-select>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<script setup lang="ts">
import type { GitlabInstance } from "../types";

defineProps<{
  model: {
    name: string;
    description: string;
    gitInstanceId: number | null;
  };
  instances: GitlabInstance[];
}>();

defineEmits<{
  (event: "instance-change"): void;
  (event: "reset"): void;
}>();
</script>

<style scoped>
.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
