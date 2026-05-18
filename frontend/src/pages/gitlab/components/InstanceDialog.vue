<template>
  <el-dialog :model-value="visible" :title="mode === 'create' ? '新增实例' : '编辑实例'" width="560px" @close="$emit('close')">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
      <el-form-item label="实例名称" prop="name">
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="实例地址" prop="url">
        <el-input v-model="form.url" placeholder="http://192.168.1.100:8090" />
      </el-form-item>
      <el-form-item label="访问 Token" prop="token">
        <el-input v-model="form.token" type="password" show-password placeholder="仅后端保存" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="$emit('close')">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="submit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from "vue";
import type { FormInstance, FormRules } from "element-plus";
import type { GitlabInstance } from "../types";

const props = defineProps<{
  visible: boolean;
  mode: "create" | "edit";
  row: GitlabInstance | null;
  submitting: boolean;
}>();

const emit = defineEmits<{
  (event: "close"): void;
  (event: "submit", payload: { id?: number; name: string; url: string; token: string }): void;
}>();

const formRef = ref<FormInstance>();
const form = reactive({ name: "", url: "", token: "" });

const rules: FormRules = {
  name: [{ required: true, message: "请输入实例名称", trigger: "blur" }],
  url: [{ required: true, message: "请输入实例地址", trigger: "blur" }],
  token: [{ required: true, message: "请输入访问 Token", trigger: "blur" }],
};

watch(
  () => [props.visible, props.mode, props.row],
  () => {
    if (!props.visible) {
      return;
    }

    if (props.mode === "edit" && props.row) {
      form.name = props.row.name;
      form.url = props.row.url;
      form.token = "";
    } else {
      form.name = "";
      form.url = "";
      form.token = "";
    }
  },
  { immediate: true },
);

async function submit() {
  if (!formRef.value) {
    return;
  }

  await formRef.value.validate();
  emit("submit", {
    id: props.mode === "edit" ? props.row?.id : undefined,
    name: form.name,
    url: form.url,
    token: form.token,
  });
}
</script>
