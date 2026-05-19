<template>
  <el-dialog :model-value="visible" :title="dialogTitle" width="520px" @close="emit('close')">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
      <el-form-item label="菜单名称" prop="title">
        <el-input v-model="form.title" placeholder="请输入菜单名称" />
      </el-form-item>

      <el-form-item label="路由路径" prop="path">
        <el-input v-model="form.path" placeholder="例如 /config/menu" />
      </el-form-item>

      <el-form-item label="图标" prop="icon">
        <el-input v-model="form.icon" placeholder="可选" />
      </el-form-item>

      <el-form-item label="排序" prop="sort">
        <el-input-number v-model="form.sort" :min="0" />
      </el-form-item>

      <el-form-item label="父级ID" prop="parentId">
        <el-input-number v-model="form.parentId" :min="0" />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="emit('close')">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import type { FormInstance, FormRules } from "element-plus";
import type { MenuItem } from "../types";

const props = defineProps<{
  visible: boolean;
  mode: "create" | "edit";
  submitting: boolean;
  currentRow: MenuItem | null;
  parentId: number;
}>();

const emit = defineEmits<{
  (event: "close"): void;
  (
    event: "submit",
    payload: {
      id?: number;
      title: string;
      path: string;
      icon?: string;
      sort?: number;
      parentId?: number;
    },
  ): void;
}>();

const formRef = ref<FormInstance>();
const form = reactive({
  title: "",
  path: "",
  icon: "",
  sort: 0,
  parentId: 0,
});

const rules: FormRules = {
  title: [{ required: true, message: "请输入菜单名称", trigger: "blur" }],
  path: [{ required: true, message: "请输入路由路径", trigger: "blur" }],
};

const dialogTitle = computed(() => (props.mode === "create" ? "新增菜单" : "编辑菜单"));

watch(
  () => [props.visible, props.mode, props.currentRow, props.parentId],
  () => {
    if (!props.visible) {
      return;
    }

    if (props.mode === "edit" && props.currentRow) {
      form.title = props.currentRow.title;
      form.path = props.currentRow.path;
      form.icon = props.currentRow.icon;
      form.sort = props.currentRow.sort;
      form.parentId = props.currentRow.parentId;
    } else {
      form.title = "";
      form.path = "";
      form.icon = "";
      form.sort = 0;
      form.parentId = props.parentId;
    }
  },
  { immediate: true },
);

async function handleSubmit() {
  if (!formRef.value) {
    return;
  }

  await formRef.value.validate();
  emit("submit", {
    id: props.mode === "edit" ? props.currentRow?.id : undefined,
    title: form.title,
    path: form.path,
    icon: form.icon,
    sort: form.sort,
    parentId: form.parentId,
  });
}
</script>
