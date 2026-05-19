<template>
  <el-card class="panel-card">
    <template #header>
      <div class="panel-header">
        <span>Project List</span>
        <el-input
          v-model="keywordLocal"
          placeholder="搜索项目"
          clearable
          style="max-width: 240px"
          @keyup.enter="emitSearch"
          @clear="emitSearch"
        >
          <template #append>
            <el-button @click="emitSearch">搜索</el-button>
          </template>
        </el-input>
      </div>
    </template>

    <div class="stats-row">
      <el-tag type="info">命名空间: {{ namespaceCount }}</el-tag>
      <el-tag type="success">当前页项目: {{ currentPageProjectCount }}</el-tag>
      <el-tag type="warning">项目总数: {{ result.total }}</el-tag>
    </div>

    <el-table
      :data="groupedRows"
      border
      stripe
      row-key="rowKey"
      :tree-props="{ children: 'children' }"
      :default-expand-all="true"
      v-loading="loading"
    >
      <el-table-column label="项目名" min-width="220">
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
      <el-table-column label="默认分支" width="120">
        <template #default="{ row }">
          <span v-if="row.isGroup">-</span>
          <span v-else>{{ row.defaultBranch || "-" }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button v-if="!row.isGroup" size="small" @click="$emit('show-branches', row)">分支</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pager-wrap">
      <el-pagination
        background
        layout="total, prev, pager, next, sizes"
        :total="result.total"
        :current-page="result.page"
        :page-size="result.pageSize"
        :page-sizes="[10, 20, 50]"
        @current-change="onPageChange"
        @size-change="onPageSizeChange"
      />
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { GitlabProject, PagedResult } from "../types";

type GroupedProjectRow = {
  rowKey: string;
  isGroup: boolean;
  namespaceLabel: string;
  name: string;
  pathWithNamespace: string;
  defaultBranch: string;
  id: number;
  namespaceProjectCount: number;
  children?: GroupedProjectRow[];
};

const props = defineProps<{
  loading: boolean;
  keyword: string;
  result: PagedResult<GitlabProject>;
}>();

const emit = defineEmits<{
  (event: "search", keyword: string): void;
  (event: "show-branches", row: GitlabProject): void;
  (event: "change-page", page: number): void;
  (event: "change-size", size: number): void;
}>();

const keywordLocal = ref(props.keyword);
watch(
  () => props.keyword,
  (value) => {
    keywordLocal.value = value;
  },
);

function emitSearch() {
  emit("search", keywordLocal.value);
}

const groupedRows = computed<GroupedProjectRow[]>(() => {
  const map = new Map<string, GroupedProjectRow>();

  for (const project of props.result.items) {
    const namespace = getNamespace(project.pathWithNamespace);
    const groupKey = `namespace:${namespace}`;

    if (!map.has(groupKey)) {
      map.set(groupKey, {
        rowKey: groupKey,
        isGroup: true,
        namespaceLabel: namespace,
        name: namespace,
        pathWithNamespace: "",
        defaultBranch: "",
        id: -1,
        namespaceProjectCount: 0,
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
const currentPageProjectCount = computed(() => props.result.items.length);

function getNamespace(pathWithNamespace: string): string {
  const parts = pathWithNamespace.split("/").filter(Boolean);
  if (parts.length <= 1) {
    return "(无命名空间)";
  }
  return parts.slice(0, -1).join("/");
}

function onPageChange(page: number) {
  emit("change-page", page);
}

function onPageSizeChange(size: number) {
  emit("change-size", size);
}
</script>

<style scoped>
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.stats-row {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.pager-wrap {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}
</style>
