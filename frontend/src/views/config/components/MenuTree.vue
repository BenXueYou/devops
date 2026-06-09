<template>
  <el-card class="panel-card">
    <template #header>
      <div class="panel-header">
        <span>Menu Tree</span>
        <el-button size="small" type="primary" :disabled="readonly" @click="$emit('create-root')">新增应用</el-button>
      </div>
    </template>

    <el-tree
      :data="treeData"
      node-key="id"
      :props="treeProps"
      :highlight-current="true"
      :current-node-key="selectedNodeId ?? undefined"
      @node-click="onNodeClick"
      empty-text="暂无菜单"
      v-loading="loading"
    >
      <template #default="{ data }">
        <div class="tree-node" :class="{ 'is-disabled': data.effectiveEnabled === false }">
          <span class="node-title">{{ data.title }}</span>
          <el-tag size="small" effect="plain">{{ getTypeLabel(data) }}</el-tag>
          <el-tag v-if="data.enabled === false" size="small" type="danger" effect="plain">已关闭</el-tag>
          <el-tag v-else-if="data.effectiveEnabled === false" size="small" type="warning" effect="plain">已失效</el-tag>
          <el-button
            v-if="canCreateChild(data)"
            link
            type="primary"
            size="small"
            :disabled="readonly"
            @click.stop="$emit('create-child', data)"
          >
            新增子项
          </el-button>
        </div>
      </template>
    </el-tree>
  </el-card>
</template>

<script setup lang="ts">
import { ALLOWED_CHILD_TYPES, MENU_TYPE_LABEL } from "../types";
import type { MenuTreeItem } from "../types";

const props = defineProps<{
  treeData: MenuTreeItem[];
  loading: boolean;
  selectedNodeId: number | null;
  readonly?: boolean;
}>();

const emit = defineEmits<{
  (event: "select", node: MenuTreeItem): void;
  (event: "create-root"): void;
  (event: "create-child", node: MenuTreeItem): void;
}>();

const treeProps = {
  label: "title",
  children: "children",
};

function onNodeClick(node: MenuTreeItem) {
  emit("select", node);
}

function canCreateChild(node: MenuTreeItem) {
  return !props.readonly && ALLOWED_CHILD_TYPES[node.type].length > 0;
}

function getTypeLabel(node: MenuTreeItem) {
  return MENU_TYPE_LABEL[node.type];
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

.tree-node {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
}

.tree-node.is-disabled {
  color: #94a3b8;
}

.node-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
