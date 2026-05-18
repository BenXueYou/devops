<template>
  <el-drawer :model-value="visible" title="Branch Drawer" size="40%" @close="$emit('close')">
    <template #header>
      <div class="drawer-header">
        <strong>{{ projectName || '分支列表' }}</strong>
        <el-input
          v-model="keywordLocal"
          placeholder="搜索分支"
          clearable
          style="max-width: 220px"
          @keyup.enter="emitSearch"
          @clear="emitSearch"
        >
          <template #append>
            <el-button @click="emitSearch">搜索</el-button>
          </template>
        </el-input>
      </div>
    </template>

    <el-table :data="result.items" border stripe v-loading="loading">
      <el-table-column prop="name" label="分支名" min-width="180" />
      <el-table-column label="默认" width="80">
        <template #default="{ row }">{{ row.default ? '是' : '否' }}</template>
      </el-table-column>
      <el-table-column label="保护" width="80">
        <template #default="{ row }">{{ row.protected ? '是' : '否' }}</template>
      </el-table-column>
      <el-table-column label="已合并" width="90">
        <template #default="{ row }">{{ row.merged ? '是' : '否' }}</template>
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
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import type { GitlabBranch, PagedResult } from "../types";

const props = defineProps<{
  visible: boolean;
  loading: boolean;
  keyword: string;
  projectName: string;
  result: PagedResult<GitlabBranch>;
}>();

const emit = defineEmits<{
  (event: "close"): void;
  (event: "search", keyword: string): void;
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

function onPageChange(page: number) {
  emit("change-page", page);
}

function onPageSizeChange(size: number) {
  emit("change-size", size);
}
</script>

<style scoped>
.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
}

.pager-wrap {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}
</style>
