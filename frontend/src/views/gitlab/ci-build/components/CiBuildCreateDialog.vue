<template>
  <el-dialog v-model="visible" title="新建打包任务" width="860px" @closed="$emit('reset')">
    <el-form :model="form" label-width="110px">
      <el-form-item label="任务名称" required>
        <el-input v-model="form.taskName" placeholder="例如 基础平台提测包" />
      </el-form-item>
      <el-form-item label="版本" required>
        <el-input v-model="form.version" placeholder="例如 2.1.0" />
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="form.description" type="textarea" :rows="3" placeholder="本次打包说明" />
      </el-form-item>
      <el-form-item label="分组">
        <el-select
          v-model="form.namespaceIds"
          multiple
          filterable
          collapse-tags
          collapse-tags-tooltip
          placeholder="可选择多个分组"
          style="width: 100%"
          :loading="namespaceLoading"
        >
          <el-option v-for="item in namespaceOptions" :key="item.id" :label="item.fullPath" :value="item.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="项目仓库" required>
        <el-select
          v-model="form.projectIds"
          multiple
          filterable
          collapse-tags
          collapse-tags-tooltip
          placeholder="可跨分组选择多个仓库"
          style="width: 100%"
          :loading="projectLoading"
        >
          <el-option
            v-for="item in selectableProjects"
            :key="item.id"
            :label="`${item.namespace} / ${item.name}`"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="分支绑定">
        <el-table :data="selectedProjects" size="small" border>
          <el-table-column prop="name" label="仓库" min-width="160" />
          <el-table-column prop="namespace" label="分组" min-width="180" />
          <el-table-column label="分支" min-width="220">
            <template #default="{ row }">
              <el-select
                v-model="selectedRefs[row.id]"
                filterable
                placeholder="选择分支"
                style="width: 100%"
                :loading="Boolean(branchLoading[row.id])"
                @visible-change="$emit('branch-dropdown', row, $event)"
              >
                <el-option
                  v-for="branch in branchOptions[row.id] || []"
                  :key="`${row.id}-${branch}`"
                  :label="branch"
                  :value="branch"
                />
              </el-select>
            </template>
          </el-table-column>
        </el-table>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" :disabled="!canSubmit" @click="$emit('submit')">
        触发打包
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { CiBuildFormState, NamespaceOption, ProjectRow } from "../types";

const props = defineProps<{
  modelValue: boolean;
  form: CiBuildFormState;
  namespaceOptions: NamespaceOption[];
  selectableProjects: ProjectRow[];
  selectedProjects: ProjectRow[];
  selectedRefs: Record<number, string>;
  branchOptions: Record<number, string[]>;
  branchLoading: Record<number, boolean>;
  namespaceLoading: boolean;
  projectLoading: boolean;
  submitting: boolean;
  canSubmit: boolean;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  submit: [];
  reset: [];
  "branch-dropdown": [row: ProjectRow, visible: boolean];
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit("update:modelValue", value),
});
</script>
