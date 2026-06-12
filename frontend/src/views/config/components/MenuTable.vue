<template>
  <el-card class="panel-card">
    <template #header>
      <div class="panel-header">
        <div class="header-title">
          <span>Menu Table</span>
          <span class="panel-tip">{{ title }}</span>
        </div>
        <div class="expand-actions">
          <el-button size="small" :disabled="!expandableRows.length" @click="expandAllRows">全部展开</el-button>
          <el-button size="small" :disabled="!expandableRows.length" @click="collapseAllRows">全部收起</el-button>
        </div>
      </div>
    </template>

    <el-table
      ref="tableRef"
      :data="tableData"
      border
      stripe
      v-loading="loading"
      row-key="id"
      :tree-props="{ children: 'children' }"
      :default-expand-all="true"
    >
      <el-table-column prop="id" label="ID" width="100" align="center" />
      <el-table-column prop="title" label="名称" min-width="120" />
      <el-table-column label="类型" width="92">
        <template #default="{ row }">
          <el-tag size="small" effect="plain">{{ getTypeLabel(row) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="path" label="路径" min-width="160" />
      <el-table-column prop="permissionCode" label="权限码" min-width="160" />
      <el-table-column label="图标" min-width="160">
        <template #default="{ row }">
          <span v-if="row.icon" class="icon-value">{{ row.icon }}</span>
          <span v-else class="empty-value">-</span>
        </template>
      </el-table-column>
      <el-table-column prop="sort" label="排序" width="80" />
      <el-table-column prop="parentId" label="父级" width="80" />
      <el-table-column label="状态" width="110">
        <template #default="{ row }">
          <el-tag v-if="row.enabled === false" size="small" type="danger">已关闭</el-tag>
          <el-tag v-else-if="row.effectiveEnabled === false" size="small" type="warning">已失效</el-tag>
          <el-tag v-else size="small" type="success">启用</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button size="small" :disabled="readonly" @click="$emit('edit', row)">编辑</el-button>
          <el-popconfirm title="确认删除该菜单及其子菜单吗？" @confirm="$emit('delete', row)">
            <template #reference>
              <el-button size="small" type="danger" :disabled="readonly">删除</el-button>
            </template>
          </el-popconfirm>
          <el-button
            v-if="canCreateChild(row)"
            size="small"
            type="primary"
            plain
            :disabled="readonly"
            @click="$emit('create-child', row)"
          >
            新增子项
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import type { TableInstance } from "element-plus";
import { ALLOWED_CHILD_TYPES, MENU_TYPE_LABEL } from "../types";
import type { MenuItem } from "../types";

type MenuTableRow = MenuItem & {
  children?: MenuTableRow[];
};

const props = defineProps<{
  loading: boolean;
  selectedNodeId: number | null;
  list: MenuItem[];
  readonly?: boolean;
}>();

defineEmits<{
  (event: "edit", row: MenuItem): void;
  (event: "delete", row: MenuItem): void;
  (event: "create-child", row: MenuItem): void;
}>();

const tableRef = ref<TableInstance>();

const tableData = computed<MenuTableRow[]>(() => {
  if (props.selectedNodeId === null) {
    return buildTree(props.list, 0);
  }
  const selected = props.list.find((item) => item.id === props.selectedNodeId);
  return selected ? [buildNode(selected, props.list)] : [];
});

const title = computed(() => {
  if (props.selectedNodeId === null) {
    return "当前展示全部菜单";
  }
  return `当前节点 ID: ${props.selectedNodeId}`;
});

const expandableRows = computed(() => collectExpandableRows(tableData.value));

function canCreateChild(row: MenuItem) {
  return !props.readonly && ALLOWED_CHILD_TYPES[row.type].length > 0;
}

function getTypeLabel(row: MenuItem) {
  return MENU_TYPE_LABEL[row.type];
}

function buildTree(list: MenuItem[], parentId: number): MenuTableRow[] {
  return list
    .filter((item) => item.parentId === parentId)
    .map((item) => buildNode(item, list));
}

function buildNode(item: MenuItem, list: MenuItem[]): MenuTableRow {
  const children = buildTree(list, item.id);
  return {
    ...item,
    children: children.length ? children : undefined,
  };
}

function collectExpandableRows(rows: MenuTableRow[]): MenuTableRow[] {
  const result: MenuTableRow[] = [];
  for (const row of rows) {
    if (row.children?.length) {
      result.push(row, ...collectExpandableRows(row.children));
    }
  }
  return result;
}

async function setAllRowsExpanded(expanded: boolean) {
  await nextTick();
  for (const row of expandableRows.value) {
    tableRef.value?.toggleRowExpansion(row, expanded);
  }
}

function expandAllRows() {
  void setAllRowsExpanded(true);
}

function collapseAllRows() {
  void setAllRowsExpanded(false);
}
</script>

<style scoped>
.panel-card {
  height: 100%;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.header-title,
.expand-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.panel-tip {
  color: #64748b;
  font-size: 12px;
}

.icon-value {
  color: #334155;
  font-family: Consolas, "Courier New", monospace;
  font-size: 12px;
}

.empty-value {
  color: #94a3b8;
}
</style>
