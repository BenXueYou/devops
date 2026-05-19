<template>
  <el-card class="panel-card">
    <template #header>
      <div class="panel-header">
        <span>Menu Tree</span>
        <el-button size="small" type="primary" @click="$emit('create-root')">新增根菜单</el-button>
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
        <div class="tree-node">
          <span>{{ data.title }}</span>
          <el-button link type="primary" size="small" @click.stop="$emit('create-child', data)">
            新增子项
          </el-button>
        </div>
      </template>
    </el-tree>
  </el-card>
</template>

<script setup lang="ts">
import type { MenuTreeItem } from "../types";

const props = defineProps<{
  treeData: MenuTreeItem[];
  loading: boolean;
  selectedNodeId: number | null;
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
  justify-content: space-between;
  gap: 8px;
}
</style>
