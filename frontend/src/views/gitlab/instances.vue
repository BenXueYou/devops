<template>
  <el-card class="page-card" v-loading="loading">
    <template #header>
      <div class="card-header">
        <span>GitLab 实例管理</span>
        <el-button type="primary">新增实例</el-button>
      </div>
    </template>

    <el-table :data="gitlabStore.instances">
      <el-table-column prop="gitlabName" label="Name" min-width="180" />
      <el-table-column prop="url" label="URL" min-width="260" />
      <el-table-column label="Status" width="120">
        <template #default="scope">
          <el-tag :type="scope.row.status === 'online' ? 'success' : 'danger'">{{ scope.row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="Token" width="120">
        <template #default="scope">
          <el-tag :type="scope.row.tokenStatus === 'valid' ? 'success' : 'warning'">{{ scope.row.tokenStatus }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="180">
        <template #default>
          <el-space>
            <el-button text size="small">Test</el-button>
            <el-button text size="small">Edit</el-button>
            <el-button text size="small" type="danger">Delete</el-button>
          </el-space>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useGitlabStore } from "@/stores/gitlab";
import { useAsyncState } from "@/hooks/useAsyncState";

const gitlabStore = useGitlabStore();
const { loading, run } = useAsyncState();

onMounted(async () => {
  await run(async () => {
    await gitlabStore.fetchInstances();
  });
});
</script>

<style scoped lang="scss">
.card-header {
  display: flex;
  justify-content: space-between;
}
</style>
