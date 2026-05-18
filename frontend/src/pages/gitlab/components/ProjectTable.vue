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

    <el-table :data="result.items" border stripe row-key="id" v-loading="loading">
      <el-table-column prop="name" label="项目名" min-width="140" />
      <el-table-column prop="pathWithNamespace" label="命名空间" min-width="220" />
      <el-table-column prop="defaultBranch" label="默认分支" width="120" />
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="$emit('show-branches', row)">分支</el-button>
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
import { ref, watch } from "vue";
import type { GitlabProject, PagedResult } from "../types";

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

.pager-wrap {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}
</style>
