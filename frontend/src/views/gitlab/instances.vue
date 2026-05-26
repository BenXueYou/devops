<template>
  <el-card class="page-card" v-loading="loading">
    <template #header>
      <div class="card-header">
        <span>GitLab 实例管理</span>
        <el-space>
          <el-button @click="loadInstances">刷新</el-button>
          <el-button type="primary" @click="openCreateDialog">新增实例</el-button>
        </el-space>
      </div>
    </template>

    <el-table :data="instances" row-key="id">
      <el-table-column prop="name" label="Name" min-width="180" />
      <el-table-column prop="url" label="URL" min-width="260" />
      <el-table-column label="Status" width="120">
        <template #default="scope">
          <el-tag :type="scope.row.status === 'online' ? 'success' : 'danger'">{{ scope.row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="Token" width="120">
        <template #default="scope">
          <el-tag :type="scope.row.tokenStatus === 'valid' ? 'success' : 'warning'">{{ scope.row.tokenStatus }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="260">
        <template #default="scope">
          <el-space>
            <el-button
              text
              size="small"
              type="primary"
              :disabled="scope.row.id === activeInstanceId"
              @click="selectInstance(scope.row.id)"
            >
              {{ scope.row.id === activeInstanceId ? "当前实例" : "使用" }}
            </el-button>
            <el-button text size="small" @click="testConnection(scope.row)">Test</el-button>
            <el-button text size="small" @click="openEditDialog(scope.row)">Edit</el-button>
            <el-button text size="small" type="danger" @click="removeInstance(scope.row)">Delete</el-button>
          </el-space>
        </template>
      </el-table-column>
    </el-table>

    <el-empty v-if="!instances.length && !loading" description="暂无 GitLab 实例" />

    <el-dialog
      :model-value="dialogVisible"
      :title="dialogMode === 'create' ? '新增实例' : '编辑实例'"
      width="560px"
      @close="closeDialog"
    >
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
        <el-button @click="closeDialog">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitDialog">确定</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";
import { useAsyncState } from "@/hooks/useAsyncState";
import {
  createInstance,
  deleteInstance,
  getInstances,
  GITLAB_ACTIVE_INSTANCE_STORAGE_KEY,
  testInstanceConnection,
  updateInstance,
} from "@/api/gitlab";
import { unwrapApiData } from "@/api/http";

interface GitlabInstanceRow {
  id: number;
  name: string;
  url: string;
  status: "online" | "offline";
  tokenStatus: "valid" | "expired";
}

interface GitlabInstanceApiRow {
  id: number;
  name: string;
  url: string;
  status?: string;
  tokenStatus?: string;
}

const { loading, run } = useAsyncState();
const instances = ref<GitlabInstanceRow[]>([]);
const activeInstanceId = ref<number | null>(readActiveInstanceId());

const dialogVisible = ref(false);
const dialogMode = ref<"create" | "edit">("create");
const submitting = ref(false);
const editingId = ref<number | null>(null);
const formRef = ref<FormInstance>();
const form = reactive({ name: "", url: "", token: "" });

const rules: FormRules = {
  name: [{ required: true, message: "请输入实例名称", trigger: "blur" }],
  url: [{ required: true, message: "请输入实例地址", trigger: "blur" }],
  token: [{ required: true, message: "请输入访问 Token", trigger: "blur" }],
};

function readActiveInstanceId(): number | null {
  const raw = localStorage.getItem(GITLAB_ACTIVE_INSTANCE_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function writeActiveInstanceId(id: number | null) {
  activeInstanceId.value = id;
  if (id === null) {
    localStorage.removeItem(GITLAB_ACTIVE_INSTANCE_STORAGE_KEY);
    return;
  }

  localStorage.setItem(GITLAB_ACTIVE_INSTANCE_STORAGE_KEY, String(id));
}

function normalizeInstances(rows: GitlabInstanceApiRow[]): GitlabInstanceRow[] {
  return rows.map((item) => ({
    id: item.id,
    name: item.name,
    url: item.url,
    status: item.status === "offline" ? "offline" : "online",
    tokenStatus: item.tokenStatus === "expired" ? "expired" : "valid",
  }));
}

async function loadInstances() {
  await run(async () => {
    const response = await getInstances();
    instances.value = normalizeInstances(unwrapApiData(response.data) as GitlabInstanceApiRow[]);

    const hasActive = instances.value.some((item) => item.id === activeInstanceId.value);
    if (!hasActive) {
      writeActiveInstanceId(instances.value[0]?.id ?? null);
    }
  });
}

function openCreateDialog() {
  dialogMode.value = "create";
  editingId.value = null;
  form.name = "";
  form.url = "";
  form.token = "";
  dialogVisible.value = true;
}

function openEditDialog(row: GitlabInstanceRow) {
  dialogMode.value = "edit";
  editingId.value = row.id;
  form.name = row.name;
  form.url = row.url;
  form.token = "";
  dialogVisible.value = true;
}

function closeDialog() {
  dialogVisible.value = false;
  formRef.value?.clearValidate();
}

async function submitDialog() {
  if (!formRef.value) {
    return;
  }

  await formRef.value.validate();
  submitting.value = true;
  try {
    if (dialogMode.value === "create") {
      await createInstance({
        name: form.name,
        url: form.url,
        token: form.token,
      });
      ElMessage.success("实例创建成功");
    } else if (editingId.value !== null) {
      await updateInstance({
        id: editingId.value,
        name: form.name,
        url: form.url,
        token: form.token,
      });
      ElMessage.success("实例更新成功");
    }

    closeDialog();
    await loadInstances();
  } catch {
    ElMessage.error(dialogMode.value === "create" ? "实例创建失败" : "实例更新失败");
  } finally {
    submitting.value = false;
  }
}

function selectInstance(id: number) {
  writeActiveInstanceId(id);
  ElMessage.success("已切换当前实例");
}

async function testConnection(row: GitlabInstanceRow) {
  try {
    const response = await testInstanceConnection({ instanceId: row.id });
    const result = unwrapApiData(response.data);
    if (result.ok) {
      ElMessage.success(result.message || "连接测试成功");
      return;
    }

    ElMessage.warning(result.message || "连接测试未通过");
  } catch {
    ElMessage.error("连接测试失败");
  }
}

async function removeInstance(row: GitlabInstanceRow) {
  try {
    await ElMessageBox.confirm(`确认删除实例 ${row.name} 吗？`, "删除确认", {
      type: "warning",
      confirmButtonText: "删除",
      cancelButtonText: "取消",
    });
  } catch {
    return;
  }

  try {
    await deleteInstance({ id: row.id });
    if (activeInstanceId.value === row.id) {
      writeActiveInstanceId(null);
    }
    ElMessage.success("实例删除成功");
    await loadInstances();
  } catch {
    ElMessage.error("实例删除失败");
  }
}

onMounted(async () => {
  await loadInstances();
});
</script>

<style scoped lang="scss">
.card-header {
  display: flex;
  justify-content: space-between;
}
</style>
