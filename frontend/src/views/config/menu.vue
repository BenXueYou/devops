<template>
  <section class="config-page">
    <el-card class="toolbar-card">
      <div class="toolbar">
        <div class="left-actions">
          <el-button type="primary" @click="openCreateRoot">新增</el-button>
          <el-button @click="handleExportJson">导出JSON</el-button>
          <el-button @click="handleExportExcel">导出Excel</el-button>
        </div>
        <div class="right-info">
          <el-tag type="info">总数 {{ menuList.length }}</el-tag>
        </div>
      </div>
    </el-card>

    <div class="main-grid">
      <div class="tree-panel">
        <MenuTree
          :tree-data="treeData"
          :loading="loading"
          :selected-node-id="selectedNodeId"
          @select="handleSelectNode"
          @create-root="openCreateRoot"
          @create-child="openCreateChild"
        />
      </div>
      <div class="table-panel">
        <MenuTable
          :list="menuList"
          :loading="loading"
          :selected-node-id="selectedNodeId"
          @edit="openEdit"
          @delete="handleDelete"
          @create-child="openCreateChild"
        />
      </div>
    </div>

    <JsonPreview :value="jsonPreview" :loading="loading" />

    <MenuFormDialog
      :visible="dialogVisible"
      :mode="dialogMode"
      :submitting="submitting"
      :current-row="currentRow"
      :parent-id="dialogParentId"
      :tree-data="treeData"
      @close="closeDialog"
      @submit="handleSubmit"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import {
  createMenu,
  deleteMenu,
  exportMenuExcel,
  exportMenuJson,
  getMenuList,
  getMenuTree,
  updateMenu,
} from "../../api/config";
import MenuTree from "./components/MenuTree.vue";
import MenuTable from "./components/MenuTable.vue";
import MenuFormDialog from "./components/MenuFormDialog.vue";
import JsonPreview from "./components/JsonPreview.vue";
import { ALLOWED_CHILD_TYPES } from "./types";
import type { ApiEnvelope, MenuItem, MenuTreeItem, MenuType } from "./types";

const loading = ref(false);
const submitting = ref(false);
const selectedNodeId = ref<number | null>(null);

const treeData = ref<MenuTreeItem[]>([]);
const menuList = ref<MenuItem[]>([]);

const dialogVisible = ref(false);
const dialogMode = ref<"create" | "edit">("create");
const dialogParentId = ref(0);
const currentRow = ref<MenuItem | null>(null);

const jsonPreview = computed(() => JSON.stringify(treeData.value, null, 2));

async function fetchData() {
  loading.value = true;
  try {
    const [treeResp, listResp] = await Promise.all([getMenuTree(), getMenuList()]);
    treeData.value = (treeResp.data as ApiEnvelope<MenuTreeItem[]>).data;
    menuList.value = (listResp.data as ApiEnvelope<MenuItem[]>).data;
  } catch {
    ElMessage.error("加载配置数据失败");
  } finally {
    loading.value = false;
  }
}

function openCreateRoot() {
  dialogMode.value = "create";
  dialogParentId.value = 0;
  currentRow.value = null;
  dialogVisible.value = true;
}

function openCreateChild(row: MenuItem) {
  if (ALLOWED_CHILD_TYPES[row.type].length === 0) {
    ElMessage.warning("当前类型不支持新增子项");
    return;
  }
  dialogMode.value = "create";
  dialogParentId.value = row.id;
  currentRow.value = null;
  dialogVisible.value = true;
}

function openEdit(row: MenuItem) {
  dialogMode.value = "edit";
  currentRow.value = row;
  dialogParentId.value = row.parentId;
  dialogVisible.value = true;
}

function closeDialog() {
  dialogVisible.value = false;
}

function handleSelectNode(node: MenuTreeItem) {
  selectedNodeId.value = node.id;
}

async function handleSubmit(payload: {
  id?: number;
  title: string;
  type: MenuType;
  path?: string;
  permissionCode?: string;
  icon?: string;
  sort?: number;
  parentId?: number;
  enabled?: boolean;
}) {
  submitting.value = true;
  try {
    if (dialogMode.value === "create") {
      await createMenu(payload);
      ElMessage.success("新增成功");
    } else {
      await updateMenu(payload as Required<typeof payload>);
      ElMessage.success("更新成功");
    }
    dialogVisible.value = false;
    await fetchData();
  } catch (error) {
    const message =
      (error as { response?: { data?: { message?: string } } }).response?.data?.message ??
      (dialogMode.value === "create" ? "新增失败" : "更新失败");
    ElMessage.error(message);
  } finally {
    submitting.value = false;
  }
}

async function handleDelete(row: MenuItem) {
  try {
    await deleteMenu(row.id);
    ElMessage.success("删除成功");
    if (selectedNodeId.value === row.id) {
      selectedNodeId.value = null;
    }
    await fetchData();
  } catch {
    ElMessage.error("删除失败");
  }
}

async function handleExportJson() {
  try {
    const response = await exportMenuJson();
    downloadFile(response.data, "menu.json");
    ElMessage.success("JSON 导出成功");
  } catch {
    ElMessage.error("JSON 导出失败");
  }
}

async function handleExportExcel() {
  try {
    const response = await exportMenuExcel();
    downloadFile(response.data, "menu.xlsx");
    ElMessage.success("Excel 导出成功");
  } catch {
    ElMessage.error("Excel 导出失败");
  }
}

function downloadFile(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(objectUrl);
}

onMounted(fetchData);
</script>

<style scoped>
.config-page {
  display: grid;
  gap: 16px;
}

.toolbar-card {
  border-radius: 12px;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.left-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.main-grid {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 16px;
}

.tree-panel,
.table-panel {
  min-height: 420px;
}

@media (max-width: 1000px) {
  .main-grid {
    grid-template-columns: 1fr;
  }
}
</style>
