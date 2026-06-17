<template>
  <section class="config-page">
    <el-card class="toolbar-card">
      <div class="toolbar">
        <div class="left-actions">
          <el-select v-model="selectedProductId" class="toolbar-select" placeholder="产品项目" @change="handleProductChange">
            <el-option v-for="product in products" :key="product.id" :label="product.name" :value="product.id">
              <span>{{ product.name }}</span>
              <span class="option-meta">{{ product.code }}</span>
            </el-option>
          </el-select>
          <el-select v-model="selectedVersionId" class="toolbar-select" placeholder="菜单版本" @change="handleVersionChange">
            <el-option v-for="version in versions" :key="version.id" :label="versionLabel(version)" :value="version.id" />
          </el-select>
          <el-button-group>
            <el-button @click="openCreateProduct">新建产品</el-button>
            <el-dropdown trigger="click" @command="handleProductCommand">
              <el-button :disabled="!currentProduct">产品操作</el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="edit">修改产品</el-dropdown-item>
                  <el-dropdown-item command="delete" divided>删除产品</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </el-button-group>
          <el-button-group>
            <el-button :disabled="!selectedProductId" @click="openCreateVersion">新建版本</el-button>
            <el-dropdown trigger="click" @command="handleVersionCommand">
              <el-button :disabled="!currentVersion">版本操作</el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="edit">修改版本</el-dropdown-item>
                  <el-dropdown-item command="copy">复制版本</el-dropdown-item>
                  <el-dropdown-item command="publish" :disabled="!canPublishVersion">发布版本</el-dropdown-item>
                  <el-dropdown-item command="default" :disabled="!currentVersion || currentVersion.isDefault">
                    设为默认
                  </el-dropdown-item>
                  <el-dropdown-item command="deprecate" :disabled="!canDeprecateVersion">废弃版本</el-dropdown-item>
                  <el-dropdown-item command="delete" divided :disabled="!currentVersion || currentVersion.isDefault">
                    删除版本
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </el-button-group>
          <el-button type="primary" :disabled="isReadonly" @click="openCreateRoot">新增</el-button>
          <el-button :disabled="isReadonly" @click="openImportJson">导入JSON</el-button>
          <el-button @click="handleExportJson">导出JSON</el-button>
          <el-button @click="handleExportExcel">导出Excel</el-button>
          <input
            ref="importInputRef"
            class="import-input"
            type="file"
            accept="application/json,.json"
            @change="handleImportJson"
          />
        </div>
        <div class="right-info">
          <el-tag :type="versionStatusTagType">{{ versionStatusLabel }}</el-tag>
          <el-tag type="info">总数 {{ menuList.length }}</el-tag>
        </div>
      </div>
    </el-card>

    <div class="main-grid">
      <div class="tree-panel">
        <MenuTree
          :tree-data="treeData"
          :loading="loading"
          :selected-node-id="selectedNodeId"
          :readonly="isReadonly"
          @select="handleSelectNode"
          @create-root="openCreateRoot"
          @create-child="openCreateChild"
        />
      </div>
      <div class="table-panel">
        <MenuTable
          :list="menuList"
          :loading="loading"
          :selected-node-id="selectedNodeId"
          :readonly="isReadonly"
          @edit="openEdit"
          @delete="handleDelete"
          @create-child="openCreateChild"
        />
      </div>
    </div>

    <JsonPreview :value="jsonPreview" :loading="loading" />

    <MenuFormDialog
      :visible="dialogVisible"
      :mode="dialogMode"
      :submitting="submitting"
      :current-row="currentRow"
      :parent-id="dialogParentId"
      :tree-data="treeData"
      @close="closeDialog"
      @submit="handleSubmit"
    />

    <el-dialog v-model="productDialogVisible" :title="productDialogTitle" width="520px">
      <el-form :model="productForm" label-width="88px">
        <el-form-item label="产品名称" required>
          <el-input v-model="productForm.name" placeholder="例如 基座应用系统管理" />
        </el-form-item>
        <el-form-item label="产品标识" required>
          <el-input v-model="productForm.code" placeholder="例如 vmicro-system" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="productForm.description" type="textarea" :rows="3" placeholder="可选" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="productForm.enabled" active-text="启用" inactive-text="停用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="productDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="productSubmitting" @click="handleProductSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="versionDialogVisible" :title="versionDialogTitle" width="520px">
      <el-form :model="versionForm" label-width="88px">
        <el-form-item label="版本号" required>
          <el-input v-model="versionForm.version" placeholder="例如 1.1.0" />
        </el-form-item>
        <el-form-item label="版本名称" required>
          <el-input v-model="versionForm.name" placeholder="例如 2026 Q2 菜单调整" />
        </el-form-item>
        <el-form-item v-if="versionDialogMode === 'create'" label="默认版本">
          <el-switch v-model="versionForm.isDefault" active-text="设为默认" inactive-text="普通版本" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="versionDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="versionSubmitting" @click="handleVersionSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="publishDialogVisible" title="发布菜单版本" width="620px">
      <el-form :model="publishForm" label-width="88px">
        <el-form-item label="仓库地址" required>
          <el-input v-model="publishForm.repoUrl" placeholder="请输入 Git 仓库地址" />
        </el-form-item>
        <el-form-item label="发布分支" required>
          <el-input v-model="publishForm.branch" placeholder="请输入目标分支" />
        </el-form-item>
        <el-form-item label="文件路径" required>
          <el-input v-model="publishForm.filePath" placeholder="例如 src/menu-data.json" />
        </el-form-item>
        <el-form-item label="Git账号">
          <el-input v-model="publishForm.username" placeholder="可选，私有仓库需填写" autocomplete="off" />
        </el-form-item>
        <el-form-item label="密码/令牌">
          <el-input
            v-model="publishForm.password"
            type="password"
            placeholder="可选，建议使用访问令牌"
            autocomplete="new-password"
            show-password
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="publishDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="publishSubmitting" @click="handlePublishSubmit">确认发布</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  copyVersion,
  createMenu,
  createProduct,
  createVersion,
  deprecateVersion,
  deleteMenu,
  deleteProduct,
  deleteVersion,
  exportMenuExcel,
  exportMenuJson,
  getPublishDefaults,
  getProducts,
  getMenuList,
  getMenuTree,
  getVersions,
  importMenuJson,
  publishVersion,
  setDefaultVersion,
  updateProduct,
  updateVersion,
  updateMenu,
} from "../../api/config";
import MenuTree from "./components/MenuTree.vue";
import MenuTable from "./components/MenuTable.vue";
import MenuFormDialog from "./components/MenuFormDialog.vue";
import JsonPreview from "./components/JsonPreview.vue";
import { ALLOWED_CHILD_TYPES } from "./types";
import type { ApiEnvelope, ConfigProduct, MenuConfigVersion, MenuItem, MenuTreeItem, MenuType } from "./types";

const loading = ref(false);
const submitting = ref(false);
const selectedNodeId = ref<number | null>(null);
const importInputRef = ref<HTMLInputElement | null>(null);

const products = ref<ConfigProduct[]>([]);
const versions = ref<MenuConfigVersion[]>([]);
const selectedProductId = ref<number | null>(null);
const selectedVersionId = ref<number | null>(null);
const productDialogVisible = ref(false);
const productDialogMode = ref<"create" | "edit">("create");
const productSubmitting = ref(false);
const versionDialogVisible = ref(false);
const versionDialogMode = ref<"create" | "edit" | "copy">("create");
const versionSubmitting = ref(false);
const publishDialogVisible = ref(false);
const publishSubmitting = ref(false);

const productForm = reactive({
  code: "",
  name: "",
  description: "",
  enabled: true,
});

const versionForm = reactive({
  version: "",
  name: "",
  isDefault: false,
});

const publishForm = reactive({
  repoUrl: "",
  branch: "",
  filePath: "src/menu-data.json",
  username: "",
  password: "",
});

const treeData = ref<MenuTreeItem[]>([]);
const menuList = ref<MenuItem[]>([]);

const dialogVisible = ref(false);
const dialogMode = ref<"create" | "edit">("create");
const dialogParentId = ref(0);
const currentRow = ref<MenuItem | null>(null);

const jsonPreview = computed(() => JSON.stringify(treeData.value, null, 2));

const currentProduct = computed(() => products.value.find((item) => item.id === selectedProductId.value) ?? null);
const currentVersion = computed(() => versions.value.find((item) => item.id === selectedVersionId.value) ?? null);
const isReadonly = computed(() => currentVersion.value?.status !== "draft");
const canPublishVersion = computed(() => currentVersion.value?.status === "draft");
const canDeprecateVersion = computed(
  () => !!currentVersion.value && currentVersion.value.status !== "deprecated" && !currentVersion.value.isDefault,
);
const menuContext = computed(() => ({
  productId: selectedProductId.value,
  versionId: selectedVersionId.value,
}));
const versionStatusLabel = computed(() => {
  if (!currentVersion.value) {
    return "未选择版本";
  }
  const labels = {
    draft: "草稿",
    published: "已发布",
    deprecated: "已废弃",
  };
  return `${labels[currentVersion.value.status]}${currentVersion.value.isDefault ? " / 默认" : ""}`;
});
const versionStatusTagType = computed(() => {
  if (currentVersion.value?.status === "draft") {
    return "warning";
  }
  if (currentVersion.value?.status === "published") {
    return "success";
  }
  return "info";
});
const productDialogTitle = computed(() => (productDialogMode.value === "create" ? "新建产品" : "修改产品"));
const versionDialogTitle = computed(() => {
  if (versionDialogMode.value === "copy") {
    return "复制版本";
  }
  return versionDialogMode.value === "create" ? "新建版本" : "修改版本";
});

async function fetchData() {
  if (!selectedProductId.value || !selectedVersionId.value) {
    treeData.value = [];
    menuList.value = [];
    return;
  }
  loading.value = true;
  try {
    const [treeResp, listResp] = await Promise.all([getMenuTree(menuContext.value), getMenuList(menuContext.value)]);
    treeData.value = (treeResp.data as ApiEnvelope<MenuTreeItem[]>).data;
    menuList.value = (listResp.data as ApiEnvelope<MenuItem[]>).data;
  } catch {
    ElMessage.error("加载配置数据失败");
  } finally {
    loading.value = false;
  }
}

async function fetchProducts() {
  const response = await getProducts();
  products.value = response.data.data;
  selectedProductId.value = products.value[0]?.id ?? null;
}

async function fetchVersions(productId: number, preferredVersionId?: number | null) {
  const response = await getVersions(productId);
  versions.value = response.data.data;
  selectedVersionId.value =
    versions.value.find((item) => item.id === preferredVersionId)?.id ??
    versions.value.find((item) => item.isDefault)?.id ?? versions.value[0]?.id ?? null;
}

async function initializePage() {
  loading.value = true;
  try {
    await fetchProducts();
    if (selectedProductId.value) {
      await fetchVersions(selectedProductId.value);
    }
    await fetchData();
  } catch {
    ElMessage.error("加载配置数据失败");
  } finally {
    loading.value = false;
  }
}

async function handleProductChange(productId: number) {
  selectedNodeId.value = null;
  await fetchVersions(productId);
  await fetchData();
}

async function handleVersionChange() {
  selectedNodeId.value = null;
  await fetchData();
}

function openCreateRoot() {
  if (isReadonly.value) {
    return;
  }
  dialogMode.value = "create";
  dialogParentId.value = 0;
  currentRow.value = null;
  dialogVisible.value = true;
}

function openCreateChild(row: MenuItem) {
  if (isReadonly.value) {
    return;
  }
  if (ALLOWED_CHILD_TYPES[row.type].length === 0) {
    ElMessage.warning("当前类型不支持新增子项");
    return;
  }
  dialogMode.value = "create";
  dialogParentId.value = row.id;
  currentRow.value = null;
  dialogVisible.value = true;
}

function openEdit(row: MenuItem) {
  if (isReadonly.value) {
    return;
  }
  dialogMode.value = "edit";
  currentRow.value = row;
  dialogParentId.value = row.parentId;
  dialogVisible.value = true;
}

function closeDialog() {
  dialogVisible.value = false;
}

function handleSelectNode(node: MenuTreeItem) {
  selectedNodeId.value = node.id;
}

async function handleSubmit(payload: {
  id?: number;
  title: string;
  type: MenuType;
  appId?: string;
  appName?: string;
  path?: string;
  permissionCode?: string;
  icon?: string;
  sort?: number;
  parentId?: number;
  enabled?: boolean;
}) {
  submitting.value = true;
  try {
    if (dialogMode.value === "create") {
      await createMenu(payload, menuContext.value);
      ElMessage.success("新增成功");
    } else {
      await updateMenu(payload as Required<typeof payload>, menuContext.value);
      ElMessage.success("更新成功");
    }
    dialogVisible.value = false;
    await fetchData();
  } catch (error) {
    const message =
      (error as { response?: { data?: { message?: string } } }).response?.data?.message ??
      (dialogMode.value === "create" ? "新增失败" : "更新失败");
    ElMessage.error(message);
  } finally {
    submitting.value = false;
  }
}

async function handleDelete(row: MenuItem) {
  if (isReadonly.value) {
    return;
  }
  try {
    await deleteMenu(row.id, menuContext.value);
    ElMessage.success("删除成功");
    if (selectedNodeId.value === row.id) {
      selectedNodeId.value = null;
    }
    await fetchData();
  } catch {
    ElMessage.error("删除失败");
  }
}

async function handleExportJson() {
  try {
    const response = await exportMenuJson(menuContext.value);
    downloadFile(response.data, buildExportFileName("json"));
    ElMessage.success("JSON 导出成功");
  } catch {
    ElMessage.error("JSON 导出失败");
  }
}

function openImportJson() {
  if (isReadonly.value) {
    return;
  }
  importInputRef.value?.click();
}

async function handleImportJson(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) {
    return;
  }

  try {
    const text = await file.text();
    const payload = JSON.parse(text);
    await ElMessageBox.confirm("导入后将覆盖当前菜单配置，确认继续吗？", "导入JSON", {
      type: "warning",
      confirmButtonText: "确认导入",
      cancelButtonText: "取消",
    });
    const response = await importMenuJson(payload, menuContext.value);
    const result = (response.data as ApiEnvelope<{ imported: number; iconImported?: number; sortImported?: number }>).data;
    selectedNodeId.value = null;
    await fetchData();
    ElMessage.success(
      `JSON 导入成功，菜单 ${result.imported} 条，图标 ${result.iconImported ?? 0} 条，排序 ${result.sortImported ?? 0} 条`,
    );
  } catch (error) {
    if (error === "cancel" || error === "close") {
      return;
    }
    const message =
      (error as { response?: { data?: { message?: string } } }).response?.data?.message ?? "JSON 导入失败";
    ElMessage.error(message);
  }
}

async function handleExportExcel() {
  try {
    const response = await exportMenuExcel(menuContext.value);
    downloadFile(response.data, buildExportFileName("xlsx"));
    ElMessage.success("Excel 导出成功");
  } catch {
    ElMessage.error("Excel 导出失败");
  }
}

function downloadFile(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(objectUrl);
}

function openCreateProduct() {
  productDialogMode.value = "create";
  resetProductForm();
  productDialogVisible.value = true;
}

function openEditProduct() {
  if (!currentProduct.value) {
    return;
  }
  productDialogMode.value = "edit";
  productForm.code = currentProduct.value.code;
  productForm.name = currentProduct.value.name;
  productForm.description = currentProduct.value.description ?? "";
  productForm.enabled = currentProduct.value.enabled;
  productDialogVisible.value = true;
}

async function handleProductSubmit() {
  const code = productForm.code.trim();
  const name = productForm.name.trim();
  if (!code || !name) {
    ElMessage.warning("产品名称和产品标识不能为空");
    return;
  }

  productSubmitting.value = true;
  try {
    if (productDialogMode.value === "create") {
      await createProduct({
        code,
        name,
        description: productForm.description.trim(),
        enabled: productForm.enabled,
      });
      await fetchProducts();
      selectedProductId.value = products.value.find((item) => item.code === code)?.id ?? selectedProductId.value;
      ElMessage.success("产品创建成功");
    } else if (currentProduct.value) {
      const editingId = currentProduct.value.id;
      await updateProduct(editingId, {
        code,
        name,
        description: productForm.description.trim(),
        enabled: productForm.enabled,
      });
      await fetchProducts();
      selectedProductId.value = products.value.find((item) => item.id === editingId)?.id ?? selectedProductId.value;
      ElMessage.success("产品更新成功");
    }

    if (selectedProductId.value) {
      await fetchVersions(selectedProductId.value, selectedVersionId.value);
    }
    productDialogVisible.value = false;
    await fetchData();
  } catch (error) {
    handlePromptOrApiError(error, productDialogMode.value === "create" ? "产品创建失败" : "产品更新失败");
  } finally {
    productSubmitting.value = false;
  }
}

async function handleDeleteProduct() {
  if (!currentProduct.value) {
    return;
  }
  const product = currentProduct.value;
  try {
    await ElMessageBox.confirm(`确认删除产品“${product.name}”吗？`, "删除产品", {
      type: "warning",
      confirmButtonText: "删除",
      cancelButtonText: "取消",
    });
    await deleteProduct(product.id);
    await fetchProducts();
    if (selectedProductId.value) {
      await fetchVersions(selectedProductId.value);
    } else {
      versions.value = [];
      selectedVersionId.value = null;
    }
    selectedNodeId.value = null;
    await fetchData();
    ElMessage.success("产品删除成功");
  } catch (error) {
    handlePromptOrApiError(error, "产品删除失败");
  }
}

function openCreateVersion() {
  if (!selectedProductId.value) {
    return;
  }
  versionDialogMode.value = "create";
  resetVersionForm();
  versionDialogVisible.value = true;
}

function openEditVersion() {
  if (!currentVersion.value) {
    return;
  }
  versionDialogMode.value = "edit";
  versionForm.version = currentVersion.value.version;
  versionForm.name = currentVersion.value.name;
  versionForm.isDefault = currentVersion.value.isDefault;
  versionDialogVisible.value = true;
}

function openCopyVersion() {
  if (!currentVersion.value) {
    return;
  }
  versionDialogMode.value = "copy";
  versionForm.version = "";
  versionForm.name = `${currentVersion.value.name} 副本`;
  versionForm.isDefault = false;
  versionDialogVisible.value = true;
}

async function handleVersionSubmit() {
  if (!selectedProductId.value) {
    return;
  }
  const version = versionForm.version.trim();
  const name = versionForm.name.trim();
  if (!version || !name) {
    ElMessage.warning("版本号和版本名称不能为空");
    return;
  }

  versionSubmitting.value = true;
  try {
    if (versionDialogMode.value === "create") {
      await createVersion(selectedProductId.value, { version, name, isDefault: versionForm.isDefault });
      await refreshVersionsAfterChange(version);
      ElMessage.success("版本创建成功");
    } else if (versionDialogMode.value === "edit" && currentVersion.value) {
      const editingId = currentVersion.value.id;
      await updateVersion(editingId, { version, name });
      await fetchVersions(selectedProductId.value, editingId);
      ElMessage.success("版本更新成功");
    } else if (versionDialogMode.value === "copy" && currentVersion.value) {
      await copyVersion(currentVersion.value.id, { version, name });
      await refreshVersionsAfterChange(version);
      ElMessage.success("版本复制成功");
    }

    versionDialogVisible.value = false;
    selectedNodeId.value = null;
    await fetchData();
  } catch (error) {
    const fallback = versionDialogMode.value === "copy" ? "版本复制失败" : versionDialogMode.value === "edit" ? "版本更新失败" : "版本创建失败";
    handlePromptOrApiError(error, fallback);
  } finally {
    versionSubmitting.value = false;
  }
}

async function handleDeleteVersion() {
  if (!currentVersion.value || !selectedProductId.value) {
    return;
  }
  const version = currentVersion.value;
  try {
    await ElMessageBox.confirm(`确认删除版本“${version.version} ${version.name}”及其菜单配置吗？`, "删除版本", {
      type: "warning",
      confirmButtonText: "删除",
      cancelButtonText: "取消",
    });
    await deleteVersion(version.id);
    await fetchVersions(selectedProductId.value);
    selectedNodeId.value = null;
    await fetchData();
    ElMessage.success("版本删除成功");
  } catch (error) {
    handlePromptOrApiError(error, "版本删除失败");
  }
}

async function openPublishVersion() {
  if (!currentVersion.value || !selectedProductId.value) {
    return;
  }
  try {
    const response = await getPublishDefaults();
    const defaults = response.data.data;
    publishForm.repoUrl = defaults.repoUrl;
    publishForm.branch = defaults.branch;
    publishForm.filePath = defaults.filePath || "src/menu-data.json";
    publishForm.username = defaults.username ?? "";
    publishForm.password = "";
    publishDialogVisible.value = true;
  } catch (error) {
    handlePromptOrApiError(error, "加载发布配置失败");
  }
}

async function handlePublishSubmit() {
  if (!currentVersion.value || !selectedProductId.value) {
    return;
  }
  const repoUrl = publishForm.repoUrl.trim();
  const branch = publishForm.branch.trim();
  const filePath = publishForm.filePath.trim();
  const username = publishForm.username.trim();
  const password = publishForm.password.trim();
  if (!repoUrl || !branch || !filePath) {
    ElMessage.warning("仓库地址、发布分支和文件路径不能为空");
    return;
  }
  if (filePath.startsWith("/") || filePath.includes("..")) {
    ElMessage.warning("文件路径必须是安全的相对路径");
    return;
  }

  publishSubmitting.value = true;
  try {
    await ElMessageBox.confirm("确认将当前菜单版本发布到指定 Git 仓库吗？发布成功后该版本将进入只读状态。", "确认发布", {
      type: "warning",
      confirmButtonText: "确认发布",
      cancelButtonText: "取消",
    });
    const response = await publishVersion(currentVersion.value.id, { repoUrl, branch, filePath, username, password });
    const result = (response.data as ApiEnvelope<{ publish?: { changed?: boolean } }>).data;
    await fetchVersions(selectedProductId.value, currentVersion.value.id);
    publishDialogVisible.value = false;
    ElMessage.success(result.publish?.changed === false ? "版本发布成功，菜单数据无变化" : "版本发布成功，菜单数据已同步到发布仓库");
  } catch (error) {
    handlePromptOrApiError(error, "版本发布失败");
  } finally {
    publishSubmitting.value = false;
  }
}

async function handleSetDefaultVersion() {
  if (!currentVersion.value || !selectedProductId.value) {
    return;
  }
  try {
    await setDefaultVersion(currentVersion.value.id);
    await fetchVersions(selectedProductId.value);
    ElMessage.success("默认版本设置成功");
  } catch (error) {
    handlePromptOrApiError(error, "默认版本设置失败");
  }
}

async function handleDeprecateVersion() {
  if (!currentVersion.value || !selectedProductId.value) {
    return;
  }
  try {
    await ElMessageBox.confirm("确认废弃该版本吗？", "废弃版本", { type: "warning" });
    await deprecateVersion(currentVersion.value.id);
    await fetchVersions(selectedProductId.value);
    ElMessage.success("版本已废弃");
  } catch (error) {
    handlePromptOrApiError(error, "版本废弃失败");
  }
}

function handleProductCommand(command: string) {
  if (command === "edit") {
    openEditProduct();
    return;
  }
  if (command === "delete") {
    void handleDeleteProduct();
  }
}

function handleVersionCommand(command: string) {
  const handlers: Record<string, () => void> = {
    edit: openEditVersion,
    copy: openCopyVersion,
    publish: () => void openPublishVersion(),
    default: () => void handleSetDefaultVersion(),
    deprecate: () => void handleDeprecateVersion(),
    delete: () => void handleDeleteVersion(),
  };
  handlers[command]?.();
}

function resetProductForm() {
  productForm.code = "";
  productForm.name = "";
  productForm.description = "";
  productForm.enabled = true;
}

function resetVersionForm() {
  versionForm.version = "";
  versionForm.name = "";
  versionForm.isDefault = false;
}

async function refreshVersionsAfterChange(versionNo: string) {
  if (!selectedProductId.value) {
    return;
  }
  await fetchVersions(selectedProductId.value);
  selectedVersionId.value = versions.value.find((item) => item.version === versionNo)?.id ?? selectedVersionId.value;
}

function versionLabel(version: MenuConfigVersion) {
  const statusLabels = {
    draft: "草稿",
    published: "发布",
    deprecated: "废弃",
  };
  return `${version.version} ${version.name} [${statusLabels[version.status]}${version.isDefault ? " 默认" : ""}]`;
}

function handlePromptOrApiError(error: unknown, fallback: string) {
  if (error === "cancel" || error === "close") {
    return;
  }
  const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message ?? fallback;
  ElMessage.error(message);
}

function buildExportFileName(type: "json" | "xlsx") {
  const product = products.value.find((item) => item.id === selectedProductId.value);
  const version = currentVersion.value;
  if (!product || !version) {
    return type === "json" ? "menu-data.json" : "menu.xlsx";
  }
  return `menu-data-${product.code}-${version.version}.${type}`;
}

onMounted(initializePage);
</script>

<style scoped>
.config-page {
  display: grid;
  gap: 16px;
}

.toolbar-card {
  border-radius: 12px;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.left-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.toolbar-select {
  width: 180px;
}

.option-meta {
  float: right;
  margin-left: 12px;
  color: #94a3b8;
  font-size: 12px;
}

.import-input {
  display: none;
}

.main-grid {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 16px;
}

.tree-panel,
.table-panel {
  min-height: 420px;
}

@media (max-width: 1000px) {
  .main-grid {
    grid-template-columns: 1fr;
  }
}
</style>
