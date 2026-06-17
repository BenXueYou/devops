<template>
  <el-card class="page-card" v-loading="loading">
    <template #header>
      <div class="card-header">
        <span>GitLab 项目浏览</span>
        <div class="filters">
          <el-select
            v-model="activeInstanceId"
            placeholder="选择实例"
            style="width: 220px"
            :disabled="!instances.length"
            @change="handleInstanceChange"
          >
            <el-option v-for="item in instances" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
          <el-input
            v-model="keyword"
            placeholder="搜索项目"
            style="width: 260px"
            clearable
            @clear="loadProjects"
            @keyup.enter="loadProjects"
          >
            <template #append>
              <el-button @click="loadProjects">搜索</el-button>
            </template>
          </el-input>
        </div>
      </div>
    </template>

    <div class="stats-row">
      <div class="stats-tags">
        <el-tag type="primary">实例: {{ activeInstanceName || "未选择" }}</el-tag>
        <el-tag type="info">命名空间: {{ namespaceCount }}</el-tag>
        <el-tag type="success">当前项目: {{ filteredProjects.length }}</el-tag>
        <el-tag type="warning">分组行: {{ groupedRows.length }}</el-tag>
      </div>
      <div class="expand-actions">
        <el-button size="small" :disabled="!groupedRows.length" @click="expandAllRows">全部展开</el-button>
        <el-button size="small" :disabled="!groupedRows.length" @click="collapseAllRows">全部收起</el-button>
      </div>
    </div>

    <el-table
      ref="tableRef"
      :data="groupedRows"
      stripe
      row-key="rowKey"
      :tree-props="{ children: 'children' }"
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
    </el-table>

    <el-empty v-if="!groupedRows.length && !loading" :description="emptyDescription" />
  </el-card>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import type { TableInstance } from "element-plus";
import { useAsyncState } from "@/hooks/useAsyncState";
import type { GitlabProject } from "@/types/gitlab";
import { getInstances, getProjects, GITLAB_ACTIVE_INSTANCE_STORAGE_KEY } from "@/api/gitlab";
import { unwrapApiData } from "@/api/http";

type GroupedProjectRow = GitlabProject & {
  rowKey: string;
  isGroup: boolean;
  namespaceLabel: string;
  namespaceProjectCount: number;
  children?: GroupedProjectRow[];
};

interface GitlabInstanceOption {
  id: number;
  name: string;
}

const keyword = ref("");
const instances = ref<GitlabInstanceOption[]>([]);
const projects = ref<GitlabProject[]>([]);
const tableRef = ref<TableInstance>();
const activeInstanceId = ref<number | null>(readActiveInstanceId());
const { loading, run } = useAsyncState();

const filteredProjects = computed(() => {
  return projects.value;
});

const activeInstanceName = computed(() => instances.value.find((item) => item.id === activeInstanceId.value)?.name || "");

const emptyDescription = computed(() => {
  if (!instances.value.length) {
    return "暂无可用的 GitLab 实例";
  }

  if (!activeInstanceId.value) {
    return "请先选择 GitLab 实例";
  }

  return "暂无项目数据";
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

function readActiveInstanceId(): number | null {
  const raw = localStorage.getItem(GITLAB_ACTIVE_INSTANCE_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function writeActiveInstanceId(id: number | null) {
  activeInstanceId.value = id;
  if (id === null) {
    localStorage.removeItem(GITLAB_ACTIVE_INSTANCE_STORAGE_KEY);
    return;
  }

  localStorage.setItem(GITLAB_ACTIVE_INSTANCE_STORAGE_KEY, String(id));
}

function getNamespace(pathWithNamespace: string): string {
  const parts = pathWithNamespace.split("/").filter(Boolean);
  if (parts.length <= 1) {
    return "(无命名空间)";
  }
  return parts.slice(0, -1).join("/");
}

async function loadInstances() {
  const response = await getInstances();
  const rows = unwrapApiData(response.data) as Array<{ id: number; name: string }>;
  instances.value = rows.map((item) => ({
    id: item.id,
    name: item.name,
  }));

  const hasActive = instances.value.some((item) => item.id === activeInstanceId.value);
  if (!hasActive) {
    writeActiveInstanceId(instances.value[0]?.id ?? null);
  }
}

async function loadProjects() {
  if (!activeInstanceId.value) {
    projects.value = [];
    return;
  }

  try {
    const response = await getProjects({
      instanceId: activeInstanceId.value,
      keyword: keyword.value.trim() || undefined,
      page: 1,
      pageSize: 10000,
    });
    const result = unwrapApiData(response.data) as {
      items: Array<{
        id: number;
        name: string;
        pathWithNamespace?: string;
        defaultBranch: string;
        visibility: "private" | "internal" | "public";
        updatedAt?: string;
        lastActivityAt?: string;
      }>;
    };
    projects.value = result.items.map((item) => ({
      id: String(item.id),
      name: item.name,
      pathWithNamespace: item.pathWithNamespace || item.name,
      defaultBranch: item.defaultBranch,
      visibility: item.visibility,
      updatedAt: item.updatedAt || item.lastActivityAt || "-",
    }));
  } catch {
    ElMessage.error("加载项目失败");
  }
}

async function handleInstanceChange(value: number) {
  writeActiveInstanceId(value);
  await loadProjects();
}

async function setAllRowsExpanded(expanded: boolean) {
  await nextTick();
  for (const row of groupedRows.value) {
    tableRef.value?.toggleRowExpansion(row, expanded);
  }
}

function expandAllRows() {
  void setAllRowsExpanded(true);
}

function collapseAllRows() {
  void setAllRowsExpanded(false);
}

onMounted(async () => {
  await run(async () => {
    await loadInstances();
    await loadProjects();
  });
});
</script>

<style scoped lang="scss">
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.filters {
  display: flex;
  gap: 12px;
}

.stats-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.stats-tags,
.expand-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
