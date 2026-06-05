<template>
  <el-dialog :model-value="visible" :title="dialogTitle" width="520px" @close="emit('close')">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
      <el-form-item label="菜单名称" prop="title">
        <el-input v-model="form.title" placeholder="请输入菜单名称" />
      </el-form-item>

      <el-form-item label="菜单类型" prop="type">
        <el-select v-model="form.type" @change="validateRelationFields">
          <el-option v-for="type in typeOptions" :key="type" :label="MENU_TYPE_LABEL[type]" :value="type" />
        </el-select>
      </el-form-item>

      <el-form-item label="上级菜单" prop="parentId">
        <el-tree-select
          v-model="form.parentId"
          :data="parentOptions"
          :props="treeSelectProps"
          check-strictly
          default-expand-all
          :render-after-expand="false"
          @change="validateRelationFields"
        />
      </el-form-item>

      <el-form-item :label="pathLabel" prop="path">
        <el-input v-model="form.path" :placeholder="pathPlaceholder" />
      </el-form-item>

      <el-form-item label="权限码" prop="permissionCode">
        <el-input v-model="form.permissionCode" placeholder="例如 config:menu:create" />
      </el-form-item>

      <el-form-item label="图标" prop="icon">
        <el-input v-model="form.icon" placeholder="可选" />
      </el-form-item>

      <el-form-item label="排序" prop="sort">
        <el-input-number v-model="form.sort" :min="0" />
      </el-form-item>

      <el-form-item label="状态" prop="enabled">
        <el-switch v-model="form.enabled" active-text="启用" inactive-text="关闭" />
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
import {
  ALLOWED_CHILD_TYPES,
  ALLOWED_PARENT_TYPES,
  MENU_TYPE_LABEL,
} from "../types";
import type { MenuItem, MenuTreeItem, MenuType } from "../types";

const props = defineProps<{
  visible: boolean;
  mode: "create" | "edit";
  submitting: boolean;
  currentRow: MenuItem | null;
  parentId: number;
  treeData: MenuTreeItem[];
}>();

const emit = defineEmits<{
  (event: "close"): void;
  (
    event: "submit",
    payload: {
      id?: number;
      title: string;
      type: MenuType;
      path?: string;
      permissionCode?: string;
      icon?: string;
      sort?: number;
      parentId?: number;
      enabled?: boolean;
    },
  ): void;
}>();

const formRef = ref<FormInstance>();
const form = reactive({
  title: "",
  type: "app" as MenuType,
  path: "",
  permissionCode: "",
  icon: "",
  sort: 0,
  parentId: 0,
  enabled: true,
});

const rules: FormRules = {
  title: [{ required: true, message: "请输入菜单名称", trigger: "blur" }],
  type: [{ required: true, message: "请选择菜单类型", trigger: "change" }],
  parentId: [{ validator: validateParentType, trigger: "change" }],
  path: [{ validator: validatePath, trigger: "blur" }],
  permissionCode: [{ validator: validatePermissionCode, trigger: "blur" }],
};

const treeSelectProps = {
  label: "title",
  value: "id",
  children: "children",
  disabled: "disabled",
};

const dialogTitle = computed(() => (props.mode === "create" ? "新增菜单" : "编辑菜单"));

const parentOptions = computed(() => [
  {
    id: 0,
    title: "主类目",
    type: "root",
    disabled: false,
    children: buildParentOptions(props.treeData),
  },
]);

const typeOptions = computed(() => {
  const parentType = getParentType(form.parentId);
  return ALLOWED_CHILD_TYPES[parentType];
});

const pathLabel = computed(() => {
  if (form.type === "menu") {
    return "路由路径";
  }
  return "路径/标识";
});

const pathPlaceholder = computed(() => {
  if (form.type === "menu") {
    return "例如 /config/menu";
  }
  return "可选";
});

watch(
  () => [props.visible, props.mode, props.currentRow, props.parentId],
  () => {
    if (!props.visible) {
      return;
    }

    if (props.mode === "edit" && props.currentRow) {
      form.title = props.currentRow.title;
      form.type = props.currentRow.type;
      form.path = props.currentRow.path;
      form.permissionCode = props.currentRow.permissionCode;
      form.icon = props.currentRow.icon;
      form.sort = props.currentRow.sort;
      form.parentId = props.currentRow.parentId;
      form.enabled = props.currentRow.enabled;
    } else {
      form.title = "";
      form.type = ALLOWED_CHILD_TYPES[getParentType(props.parentId)][0] ?? "app";
      form.path = "";
      form.permissionCode = "";
      form.icon = "";
      form.sort = 0;
      form.parentId = props.parentId;
      form.enabled = true;
    }
    formRef.value?.clearValidate();
  },
  { immediate: true },
);

watch(
  () => form.type,
  () => {
    formRef.value?.validateField("path");
    formRef.value?.validateField("permissionCode");
  },
);

async function handleSubmit() {
  if (!formRef.value) {
    return;
  }

  await formRef.value.validate();
  emit("submit", {
    id: props.mode === "edit" ? props.currentRow?.id : undefined,
    title: form.title,
    type: form.type,
    path: form.path,
    permissionCode: form.permissionCode,
    icon: form.icon,
    sort: form.sort,
    parentId: form.parentId,
    enabled: form.enabled,
  });
}

function validateRelationFields() {
  formRef.value?.validateField("parentId");
  formRef.value?.validateField("type");
}

function validateParentType(_: unknown, value: number, callback: (error?: Error) => void) {
  const parentType = getParentType(value);
  const allowedParents = ALLOWED_PARENT_TYPES[form.type];
  if (!allowedParents.includes(parentType)) {
    callback(new Error(getParentTypeError(form.type)));
    return;
  }
  callback();
}

function validatePath(_: unknown, value: string, callback: (error?: Error) => void) {
  if (form.type === "menu" && !value?.trim()) {
    callback(new Error("请输入路由路径"));
    return;
  }
  callback();
}

function validatePermissionCode(_: unknown, value: string, callback: (error?: Error) => void) {
  if (form.type === "button" && !value?.trim()) {
    callback(new Error("请输入权限码"));
    return;
  }
  callback();
}

function getParentType(parentId: number): MenuType | "root" {
  if (parentId === 0) {
    return "root";
  }
  return findNode(props.treeData, parentId)?.type ?? "root";
}

function getParentTypeError(type: MenuType) {
  const allowed = ALLOWED_PARENT_TYPES[type].map((item) => (item === "root" ? "主类目" : MENU_TYPE_LABEL[item]));
  return `${MENU_TYPE_LABEL[type]}的上级菜单必须是${allowed.join("、")}`;
}

function buildParentOptions(nodes: MenuTreeItem[]): Array<MenuTreeItem & { disabled?: boolean }> {
  return nodes
    .filter((node) => node.id !== props.currentRow?.id)
    .map((node) => ({
      ...node,
      disabled: false,
      children: buildParentOptions(node.children ?? []),
    }));
}

function findNode(nodes: MenuTreeItem[], id: number): MenuTreeItem | undefined {
  for (const node of nodes) {
    if (node.id === id) {
      return node;
    }
    const child = findNode(node.children ?? [], id);
    if (child) {
      return child;
    }
  }
  return undefined;
}

</script>
