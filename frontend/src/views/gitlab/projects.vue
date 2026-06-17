<template>
  <el-card class="page-card" v-loading="loading || namespaceLoading">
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
            placeholder="搜索分组"
            style="width: 260px"
            clearable
            @clear="loadNamespaces"
            @keyup.enter="loadNamespaces"
          >
            <template #append>
              <el-button @click="loadNamespaces">搜索</el-button>
            </template>
          </el-input>
        </div>
      </div>
    </template>

    <div class="stats-row">
      <div class="stats-tags">
        <el-tag type="primary">实例: {{ activeInstanceName || "未选择" }}</el-tag>
        <el-tag type="info">命名空间: {{ namespaceCount }} / {{ namespaceTotal || "-" }}</el-tag>
        <el-tag type="success">已加载项目: {{ loadedProjectCount }}</el-tag>
        <el-tag type="warning">分组行: {{ namespaceRows.length }}</el-tag>
      </div>
      <div class="expand-actions">
        <el-button size="small" :loading="namespaceLoading" :disabled="!activeInstanceId" @click="loadNamespaces">
          刷新分组
        </el-button>
      </div>
    </div>

    <el-table
      :key="tableVersion"
      :data="namespaceRows"
      lazy
      stripe
      row-key="rowKey"
      :load="loadProjectChildren"
      :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
    >
      <el-table-column label="项目名称" min-width="240">
        <template #default="{ row }">
          <strong v-if="row.isGroup">{{ row.namespaceLabel }}</strong>
          <el-button v-else-if="row.isLoadMore" text type="primary" :loading="row.loading" @click.stop="loadMoreProjects(row)">
            加载更多
          </el-button>
          <span v-else>{{ row.name }}</span>
        </template>
      </el-table-column>
      <el-table-column label="命名空间" min-width="260">
        <template #default="{ row }">
          <span v-if="row.isGroup">{{ row.fullPath }}</span>
          <span v-else-if="row.isLoadMore">已加载 {{ row.loadedCount }} / {{ row.total }}</span>
          <span v-else>{{ row.pathWithNamespace }}</span>
        </template>
      </el-table-column>
      <el-table-column label="项目数" width="120">
        <template #default="{ row }">
          <span v-if="row.isGroup && row.loading">加载中</span>
          <span v-else-if="row.isGroup">{{ row.projectCount ?? "未加载" }}</span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="默认分支" width="140">
        <template #default="{ row }">
          <span v-if="row.isGroup || row.isLoadMore">-</span>
          <span v-else>{{ row.defaultBranch }}</span>
        </template>
      </el-table-column>
      <el-table-column label="可见性" width="120">
        <template #default="{ row }">
          <span v-if="row.isGroup || row.isLoadMore">-</span>
          <span v-else>{{ row.visibility }}</span>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" width="180">
        <template #default="{ row }">
          <span v-if="row.isGroup || row.isLoadMore">-</span>
          <span v-else>{{ row.updatedAt }}</span>
        </template>
      </el-table-column>
    </el-table>

    <div v-if="hasMoreNamespaces" class="load-more-namespaces">
      <el-button :loading="namespaceLoading" @click="loadMoreNamespaces">加载更多分组</el-button>
    </div>

    <el-empty v-if="!namespaceRows.length && !loading && !namespaceLoading" :description="emptyDescription" />
  </el-card>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import { useAsyncState } from "@/hooks/useAsyncState";
import type { GitlabProject } from "@/types/gitlab";
import { getInstances, getNamespaces, getProjects, GITLAB_ACTIVE_INSTANCE_STORAGE_KEY } from "@/api/gitlab";
import { unwrapApiData } from "@/api/http";

type NamespaceRow = {
  rowKey: string;
  isGroup: true;
  namespaceId: number;
  namespaceLabel: string;
  fullPath: string;
  hasChildren: true;
  projectCount?: number;
  loadedProjectCount?: number;
  nextProjectPage?: number;
  projectsFullyLoaded?: boolean;
  loading?: boolean;
  children?: TableChildRow[];
};

type ProjectRow = GitlabProject & {
  rowKey: string;
  isGroup: false;
  isLoadMore?: false;
};

type LoadMoreRow = {
  rowKey: string;
  isGroup: false;
  isLoadMore: true;
  parentNamespaceId: number;
  loadedCount: number;
  total: number;
  loading?: boolean;
};

interface GitlabInstanceOption {
  id: number;
  name: string;
}

interface GitlabNamespaceOption {
  id: number;
  name: string;
  fullPath: string;
}

const keyword = ref("");
const instances = ref<GitlabInstanceOption[]>([]);
const namespaceRows = ref<NamespaceRow[]>([]);
const tableVersion = ref(0);
const activeInstanceId = ref<number | null>(readActiveInstanceId());
const { loading, run } = useAsyncState();
const projectPageSize = 100;
const namespacePageSize = 100;
const namespaceLoading = ref(false);
const namespacePage = ref(1);
const namespaceTotal = ref(0);

type TableChildRow = ProjectRow | LoadMoreRow;
type LoadResolve = (data: TableChildRow[]) => void;

const activeInstanceName = computed(() => instances.value.find((item) => item.id === activeInstanceId.value)?.name || "");

const emptyDescription = computed(() => {
  if (!instances.value.length) {
    return "暂无可用的 GitLab 实例";
  }

  if (!activeInstanceId.value) {
    return "请先选择 GitLab 实例";
  }

  return "暂无分组数据";
});

const namespaceCount = computed(() => namespaceRows.value.length);
const loadedProjectCount = computed(() =>
  namespaceRows.value.reduce((sum, row) => sum + (row.loadedProjectCount || 0), 0),
);
const hasMoreNamespaces = computed(() => namespaceRows.value.length < namespaceTotal.value);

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

async function loadNamespaces() {
  if (!activeInstanceId.value) {
    namespaceRows.value = [];
    namespaceTotal.value = 0;
    tableVersion.value += 1;
    return;
  }

  namespaceLoading.value = true;
  try {
    namespacePage.value = 1;
    const result = await loadNamespacesPage(namespacePage.value);
    namespaceTotal.value = result.total;
    namespaceRows.value = buildNamespaceRows(result.items);
    tableVersion.value += 1;
  } catch {
    ElMessage.error("加载分组失败");
  } finally {
    namespaceLoading.value = false;
  }
}

async function loadMoreNamespaces() {
  if (!activeInstanceId.value || namespaceLoading.value || !hasMoreNamespaces.value) {
    return;
  }

  namespaceLoading.value = true;
  try {
    namespacePage.value += 1;
    const result = await loadNamespacesPage(namespacePage.value);
    namespaceTotal.value = result.total;
    namespaceRows.value.push(...buildNamespaceRows(result.items));
  } catch {
    namespacePage.value -= 1;
    ElMessage.error("加载更多分组失败");
  } finally {
    namespaceLoading.value = false;
  }
}

async function loadNamespacesPage(page: number): Promise<{ items: GitlabNamespaceOption[]; total: number }> {
  if (!activeInstanceId.value) {
    return { items: [], total: 0 };
  }

  const response = await getNamespaces({
    instanceId: activeInstanceId.value,
    keyword: keyword.value.trim() || undefined,
    page,
    pageSize: namespacePageSize,
  });
  return unwrapApiData(response.data);
}

function buildNamespaceRows(namespaces: GitlabNamespaceOption[]): NamespaceRow[] {
  return namespaces.map((item) => ({
    rowKey: `namespace:${item.id}`,
    isGroup: true,
    namespaceId: item.id,
    namespaceLabel: item.fullPath || item.name,
    fullPath: item.fullPath || item.name,
    hasChildren: true,
    nextProjectPage: 1,
    loadedProjectCount: 0,
  }));
}

async function loadProjectChildren(row: NamespaceRow | ProjectRow | LoadMoreRow, _treeNode: unknown, resolve: LoadResolve) {
  if (!row.isGroup) {
    resolve([]);
    return;
  }

  try {
    await loadNamespaceProjectsPage(row, true);
    resolve(row.children ?? []);
  } catch {
    resolve([]);
  }
}

async function loadNamespaceProjectsPage(row: NamespaceRow, reset = false) {
  if (!activeInstanceId.value || row.loading || (!reset && row.projectsFullyLoaded)) {
    return;
  }

  if (reset) {
    row.children = [];
    row.nextProjectPage = 1;
    row.loadedProjectCount = 0;
    row.projectCount = undefined;
    row.projectsFullyLoaded = false;
  }

  row.loading = true;
  try {
    const page = row.nextProjectPage ?? 1;
    const response = await getProjects({
      instanceId: activeInstanceId.value,
      namespaceId: row.namespaceId,
      page,
      pageSize: projectPageSize,
    });
    const result = unwrapApiData(response.data);
    const rows = result.items.map((item) => ({
      id: String(item.id),
      name: item.name,
      pathWithNamespace: item.pathWithNamespace || item.name,
      defaultBranch: item.defaultBranch,
      visibility: item.visibility,
      updatedAt: item.updatedAt || item.lastActivityAt || "-",
      rowKey: `project:${item.id}`,
      isGroup: false as const,
      isLoadMore: false as const,
    }));

    const children = row.children ?? [];
    const loadMoreIndex = children.findIndex((item) => item.isLoadMore);
    if (loadMoreIndex >= 0) {
      children.splice(loadMoreIndex, 1);
    }

    children.push(...rows);
    row.children = children;
    row.projectCount = result.total;
    row.loadedProjectCount = children.filter((item) => !item.isLoadMore).length;
    row.nextProjectPage = page + 1;
    row.projectsFullyLoaded = result.items.length < projectPageSize || row.loadedProjectCount >= result.total;

    if (!row.projectsFullyLoaded) {
      children.push(buildLoadMoreRow(row));
    }
  } catch {
    ElMessage.error("加载分组项目失败");
  } finally {
    row.loading = false;
  }
}

function buildLoadMoreRow(row: NamespaceRow): LoadMoreRow {
  return {
    rowKey: `namespace:${row.namespaceId}:load-more:${row.nextProjectPage ?? 1}`,
    isGroup: false,
    isLoadMore: true,
    parentNamespaceId: row.namespaceId,
    loadedCount: row.loadedProjectCount ?? 0,
    total: row.projectCount ?? 0,
  };
}

async function handleInstanceChange(value: number) {
  writeActiveInstanceId(value);
  await loadNamespaces();
}

async function loadMoreProjects(row: LoadMoreRow) {
  const namespaceRow = namespaceRows.value.find((item) => item.namespaceId === row.parentNamespaceId);
  if (!namespaceRow || row.loading || namespaceRow.loading) {
    return;
  }

  row.loading = true;
  try {
    await loadNamespaceProjectsPage(namespaceRow);
  } finally {
    row.loading = false;
  }
}

onMounted(async () => {
  await run(async () => {
    await loadInstances();
    await loadNamespaces();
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

.load-more-namespaces {
  display: flex;
  justify-content: center;
  padding-top: 12px;
}
</style>
