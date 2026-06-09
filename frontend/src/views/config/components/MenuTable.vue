<template>
  <el-card class="panel-card">
    <template #header>
      <div class="panel-header">
        <span>Menu Table</span>
        <span class="panel-tip">{{ title }}</span>
      </div>
    </template>

    <el-table :data="tableData" border stripe v-loading="loading" row-key="id">
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="title" label="名称" min-width="120" />
      <el-table-column label="类型" width="92">
        <template #default="{ row }">
          <el-tag size="small" effect="plain">{{ getTypeLabel(row) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="path" label="路径" min-width="160" />
      <el-table-column prop="permissionCode" label="权限码" min-width="160" />
      <el-table-column prop="icon" label="图标" min-width="100" />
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
import { computed } from "vue";
import { ALLOWED_CHILD_TYPES, MENU_TYPE_LABEL } from "../types";
import type { MenuItem } from "../types";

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

const tableData = computed(() => {
  if (props.selectedNodeId === null) {
    return props.list;
  }
  return props.list.filter((item) => item.parentId === props.selectedNodeId || item.id === props.selectedNodeId);
});

const title = computed(() => {
  if (props.selectedNodeId === null) {
    return "当前展示全部菜单";
  }
  return `当前节点 ID: ${props.selectedNodeId}`;
});

function canCreateChild(row: MenuItem) {
  return !props.readonly && ALLOWED_CHILD_TYPES[row.type].length > 0;
}

function getTypeLabel(row: MenuItem) {
  return MENU_TYPE_LABEL[row.type];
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
}

.panel-tip {
  color: #64748b;
  font-size: 12px;
}
</style>
