<template>
  <el-card>
    <template #header>
      <div class="header-row">
        <span>ProjectSelector</span>
        <el-input
          v-model="keywordLocal"
          placeholder="搜索项目"
          clearable
          style="max-width: 260px"
          @keyup.enter="emitSearch"
          @clear="emitSearch"
        >
          <template #append>
            <el-button @click="emitSearch">搜索</el-button>
          </template>
        </el-input>
      </div>
    </template>

    <el-table
      :data="groupedRows"
      border
      stripe
      row-key="rowKey"
      :tree-props="{ children: 'children' }"
      :default-expand-all="true"
      @selection-change="onSelectionChange"
      v-loading="loading"
    >
      <el-table-column type="selection" width="48" :selectable="isSelectableRow" />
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
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { GitlabProject } from "../types";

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
  projects: GitlabProject[];
  loading: boolean;
  keyword: string;
}>();

const emit = defineEmits<{
  (event: "search", keyword: string): void;
  (event: "select", rows: GitlabProject[]): void;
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

  for (const project of props.projects) {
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

function getNamespace(pathWithNamespace: string): string {
  const parts = pathWithNamespace.split("/").filter(Boolean);
  if (parts.length <= 1) {
    return "(无命名空间)";
  }
  return parts.slice(0, -1).join("/");
}

function isSelectableRow(row: GroupedProjectRow) {
  return !row.isGroup;
}

function onSelectionChange(rows: GroupedProjectRow[]) {
  emit(
    "select",
    rows.filter((row) => !row.isGroup) as unknown as GitlabProject[],
  );
}
</script>

<style scoped>
.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
</style>
