<template>
  <el-card class="page-card" v-loading="loading">
    <template #header>
      <div class="card-header">
        <span>GitLab 项目浏览</span>
        <el-input v-model="keyword" placeholder="搜索项目" style="width: 260px" clearable />
      </div>
    </template>

    <div class="stats-row">
      <el-tag type="info">命名空间: {{ namespaceCount }}</el-tag>
      <el-tag type="success">当前项目: {{ filteredProjects.length }}</el-tag>
      <el-tag type="warning">分组行: {{ groupedRows.length }}</el-tag>
    </div>

    <el-table
      :data="groupedRows"
      stripe
      row-key="rowKey"
      :tree-props="{ children: 'children' }"
      :default-expand-all="true"
    >
      <el-table-column label="项目名称" min-width="240">
        <template #default="{ row }">
          <strong v-if="row.isGroup">{{ row.namespaceLabel }}（{{ row.namespaceProjectCount }}）</strong>
          <span v-else>{{ row.name }}</span>
        </template>
      </el-table-column>
      <el-table-column label="命名空间" min-width="260">
        <template #default="{ row }">
          <span v-if="row.isGroup">-</span>
          <span v-else>{{ row.pathWithNamespace }}</span>
        </template>
      </el-table-column>
      <el-table-column label="默认分支" width="140">
        <template #default="{ row }">
          <span v-if="row.isGroup">-</span>
          <span v-else>{{ row.defaultBranch }}</span>
        </template>
      </el-table-column>
      <el-table-column label="可见性" width="120">
        <template #default="{ row }">
          <span v-if="row.isGroup">-</span>
          <span v-else>{{ row.visibility }}</span>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" width="180">
        <template #default="{ row }">
          <span v-if="row.isGroup">-</span>
          <span v-else>{{ row.updatedAt }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button v-if="!row.isGroup" text size="small">绑定模板</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useGitlabStore } from "@/stores/gitlab";
import { useAsyncState } from "@/hooks/useAsyncState";
import type { GitlabProject } from "@/types/gitlab";

type GroupedProjectRow = GitlabProject & {
  rowKey: string;
  isGroup: boolean;
  namespaceLabel: string;
  namespaceProjectCount: number;
  children?: GroupedProjectRow[];
};

const keyword = ref("");
const gitlabStore = useGitlabStore();
const { loading, run } = useAsyncState();

const filteredProjects = computed(() => {
  if (!keyword.value.trim()) {
    return gitlabStore.projects;
  }
  const key = keyword.value.toLowerCase();
  return gitlabStore.projects.filter(
    (item) =>
      item.name.toLowerCase().includes(key) ||
      item.pathWithNamespace.toLowerCase().includes(key),
  );
});

const groupedRows = computed<GroupedProjectRow[]>(() => {
  const map = new Map<string, GroupedProjectRow>();

  for (const project of filteredProjects.value) {
    const namespace = getNamespace(project.pathWithNamespace);
    const groupKey = `namespace:${namespace}`;

    if (!map.has(groupKey)) {
      map.set(groupKey, {
        rowKey: groupKey,
        isGroup: true,
        namespaceLabel: namespace,
        namespaceProjectCount: 0,
        id: groupKey,
        name: namespace,
        pathWithNamespace: "",
        defaultBranch: "",
        visibility: "private",
        updatedAt: "",
        children: [],
      });
    }

    const group = map.get(groupKey) as GroupedProjectRow;
    group.namespaceProjectCount += 1;
    group.children?.push({
      ...project,
      rowKey: `project:${project.id}`,
      isGroup: false,
      namespaceLabel: namespace,
      namespaceProjectCount: 0,
      children: undefined,
    });
  }

  return Array.from(map.values());
});

const namespaceCount = computed(() => groupedRows.value.length);

function getNamespace(pathWithNamespace: string): string {
  const parts = pathWithNamespace.split("/").filter(Boolean);
  if (parts.length <= 1) {
    return "(无命名空间)";
  }
  return parts.slice(0, -1).join("/");
}

onMounted(async () => {
  await run(async () => {
    await gitlabStore.fetchProjects();
  });
});
</script>

<style scoped lang="scss">
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stats-row {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}
</style>
