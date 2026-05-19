<template>
  <el-card class="page-card" v-loading="loading">
    <template #header>
      <div class="card-header">
        <span>项目模板</span>
        <el-space>
          <el-button type="primary" @click="router.push('/workspace/templates/create')">新建模板</el-button>
          <el-button>Import</el-button>
          <el-button>Export</el-button>
        </el-space>
      </div>
    </template>

    <el-table :data="workspaceStore.templates" stripe>
      <el-table-column prop="name" label="模板名称" min-width="180" />
      <el-table-column prop="description" label="描述" min-width="240" />
      <el-table-column prop="projectCount" label="关联仓库数量" width="140" />
      <el-table-column prop="branchBinding" label="分支绑定" width="140" />
      <el-table-column label="收藏" width="110">
        <template #default="scope">
          <el-switch :model-value="scope.row.favorite" />
        </template>
      </el-table-column>
      <el-table-column prop="lastUsedAt" label="最后使用时间" width="180" />
      <el-table-column label="操作" width="280" fixed="right">
        <template #default="scope">
          <el-space>
            <el-button text size="small" @click="router.push(`/workspace/templates/${scope.row.id}/edit`)">
              编辑
            </el-button>
            <el-button text size="small">复制</el-button>
            <el-button text size="small" type="danger" @click="removeTemplate(scope.row.id)">删除</el-button>
          </el-space>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { useRouter } from "vue-router";
import { useWorkspaceStore } from "@/stores/workspace";
import { useAsyncState } from "@/hooks/useAsyncState";

const router = useRouter();
const workspaceStore = useWorkspaceStore();
const { loading, run } = useAsyncState();

onMounted(async () => {
  await run(async () => {
    await workspaceStore.fetchTemplates();
  });
});

async function removeTemplate(id: string) {
  try {
    await ElMessageBox.confirm("删除后不可恢复，是否继续？", "删除模板", {
      type: "warning",
      confirmButtonText: "删除",
      cancelButtonText: "取消",
      confirmButtonClass: "el-button--danger",
    });
  } catch {
    return;
  }

  const result = await run(async () => {
    await workspaceStore.removeTemplate(id);
    return true;
  });

  if (!result) {
    return;
  }

  ElMessage.success("模板已删除");
}
</script>

<style scoped lang="scss">
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
