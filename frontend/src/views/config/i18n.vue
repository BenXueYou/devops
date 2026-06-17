<template>
  <section class="i18n-page">
    <div class="toolbar">
      <el-select v-model="selectedProductId" class="field" placeholder="产品项目" @change="loadArtifacts">
        <el-option v-for="product in products" :key="product.id" :label="product.name" :value="product.id" />
      </el-select>
      <el-input v-model="scope.env" class="small-field" placeholder="环境" />
      <el-input v-model="scope.version" class="small-field" placeholder="版本" />
      <el-button type="primary" @click="openImport">导入</el-button>
      <el-button :disabled="!currentArtifact || readonly" @click="addEntry">新增 key</el-button>
      <el-button :disabled="!currentArtifact || readonly" :loading="saving" @click="saveCurrent">保存</el-button>
      <el-button :disabled="!currentArtifact" @click="refreshPreview">预览</el-button>
      <el-button :disabled="!currentArtifact" @click="exportCurrent">导出</el-button>
      <el-button type="success" :disabled="!currentArtifact" @click="openPublish">发布</el-button>
    </div>

    <div class="workspace">
      <aside class="side-panel">
        <el-scrollbar>
          <button
            v-for="artifact in artifacts"
            :key="artifact.id"
            class="artifact-item"
            :class="{ active: artifact.id === currentArtifact?.id }"
            @click="selectArtifact(artifact.id)"
          >
            <span>{{ artifact.name }}</span>
            <small>{{ artifact.env }} / {{ artifact.version }}</small>
          </button>
        </el-scrollbar>
      </aside>

      <main class="table-panel">
        <div v-if="currentArtifact" class="meta-row">
          <el-input v-model="editName" placeholder="配置名称" :disabled="readonly" />
          <el-select v-model="defaultLocale" class="locale-select" placeholder="默认语言" :disabled="readonly">
            <el-option v-for="locale in locales" :key="locale" :label="locale" :value="locale" />
          </el-select>
          <el-select v-model="outputFormat" class="locale-select" :disabled="readonly">
            <el-option label="平铺 key" value="flat" />
            <el-option label="嵌套对象" value="nested" />
          </el-select>
          <el-tag :type="currentArtifact.status === 'draft' ? 'warning' : 'success'">{{ currentArtifact.status }}</el-tag>
        </div>
        <el-table v-if="entries.length" :data="entries" height="590" border>
          <el-table-column prop="key" label="key" min-width="220">
            <template #default="{ row }"><el-input v-model="row.key" :disabled="readonly" /></template>
          </el-table-column>
          <el-table-column prop="module" label="模块" width="140">
            <template #default="{ row }"><el-input v-model="row.module" :disabled="readonly" /></template>
          </el-table-column>
          <el-table-column prop="enabled" label="启用" width="80">
            <template #default="{ row }"><el-switch v-model="row.enabled" :disabled="readonly" /></template>
          </el-table-column>
          <el-table-column v-for="locale in locales" :key="locale" :label="locale" min-width="180">
            <template #default="{ row }"><el-input v-model="row.values[locale]" :disabled="readonly" /></template>
          </el-table-column>
          <el-table-column label="操作" width="80" fixed="right">
            <template #default="{ $index }"><el-button link type="danger" :disabled="readonly" @click="entries.splice($index, 1)">删除</el-button></template>
          </el-table-column>
        </el-table>
        <el-empty v-else description="导入多语言 JSON 后开始编辑" />
      </main>

      <aside class="preview-panel">
        <div class="preview-head">
          <h3>预览</h3>
          <el-select v-model="previewLocale" class="locale-select" @change="refreshPreview">
            <el-option v-for="locale in locales" :key="locale" :label="locale" :value="locale" />
          </el-select>
        </div>
        <pre>{{ previewText }}</pre>
      </aside>
    </div>

    <input ref="fileInputRef" class="hidden-input" type="file" accept=".json,application/json" multiple @change="handleImportFiles" />

    <el-dialog v-model="importVisible" title="导入多语言配置" width="560px">
      <el-form label-width="92px">
        <el-form-item label="产品项目" required>
          <el-select v-model="selectedProductId" class="full">
            <el-option v-for="product in products" :key="product.id" :label="product.name" :value="product.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="环境" required><el-input v-model="scope.env" /></el-form-item>
        <el-form-item label="版本" required><el-input v-model="scope.version" /></el-form-item>
        <el-form-item label="配置名称"><el-input v-model="importName" /></el-form-item>
        <el-form-item label="默认语言"><el-input v-model="importDefaultLocale" placeholder="不填则取第一个文件语言" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="importVisible = false">取消</el-button>
        <el-button type="primary" @click="fileInputRef?.click()">选择 JSON 文件</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="publishVisible" title="发布多语言配置" width="640px">
      <PublishForm v-model="publishForm" />
      <el-checkbox v-model="publishForm.fallbackToDefault">非默认语言缺失时使用默认语言回退</el-checkbox>
      <template #footer>
        <el-button @click="publishVisible = false">取消</el-button>
        <el-button type="primary" :loading="publishing" @click="submitPublish">确认发布</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  exportI18nArtifact,
  getConfigPublishDefaults,
  getI18nArtifact,
  getI18nArtifacts,
  getProducts,
  importI18nArtifact,
  previewI18nArtifact,
  publishI18nArtifact,
  updateI18nArtifact,
  type ConfigArtifact,
  type ConfigI18nEntry,
  type PublishTargetPayload,
} from "@/api/config";
import type { ConfigProduct } from "./types";
import PublishForm from "./components/PublishForm.vue";

const MAX_IMPORT_FILE_SIZE = 2 * 1024 * 1024;

const products = ref<ConfigProduct[]>([]);
const artifacts = ref<ConfigArtifact[]>([]);
const entries = ref<ConfigI18nEntry[]>([]);
const locales = ref<string[]>([]);
const currentArtifact = ref<ConfigArtifact | null>(null);
const selectedProductId = ref<number | null>(null);
const scope = reactive({ env: "dev", version: "1.0.0" });
const editName = ref("");
const defaultLocale = ref("");
const outputFormat = ref<"flat" | "nested">("flat");
const previewLocale = ref("");
const previewText = ref("");
const saving = ref(false);
const publishing = ref(false);
const importVisible = ref(false);
const publishVisible = ref(false);
const importName = ref("多语言配置");
const importDefaultLocale = ref("");
const fileInputRef = ref<HTMLInputElement | null>(null);
const publishForm = reactive<PublishTargetPayload>({ mode: "git", repoUrl: "", branch: "", filePath: "", username: "", password: "", host: "", port: 22, remoteDir: "", fallbackToDefault: true });

const readonly = computed(() => currentArtifact.value?.status !== "draft");

onMounted(async () => {
  const productResponse = await getProducts();
  products.value = productResponse.data.data;
  selectedProductId.value = products.value[0]?.id ?? null;
  await loadArtifacts();
});

async function loadArtifacts() {
  const response = await getI18nArtifacts({ productId: selectedProductId.value || undefined });
  artifacts.value = response.data.data;
  if (!currentArtifact.value && artifacts.value.length) {
    await selectArtifact(artifacts.value[0].id);
  }
}

async function selectArtifact(id: number) {
  const response = await getI18nArtifact(id);
  currentArtifact.value = response.data.data.artifact;
  entries.value = response.data.data.entries.map((entry) => ({ ...entry, values: { ...entry.values } }));
  locales.value = response.data.data.locales;
  editName.value = currentArtifact.value.name;
  defaultLocale.value = currentArtifact.value.defaultLocale || locales.value[0] || "";
  outputFormat.value = currentArtifact.value.outputFormat;
  previewLocale.value = defaultLocale.value || locales.value[0] || "";
  await refreshPreview();
}

function openImport() {
  importVisible.value = true;
}

async function handleImportFiles(event: Event) {
  const input = event.target as HTMLInputElement;
  const selected = [...(input.files ?? [])];
  input.value = "";
  if (!selected.length) return;
  if (!selectedProductId.value || !scope.env.trim() || !scope.version.trim()) {
    ElMessage.warning("产品项目、环境和版本不能为空");
    return;
  }
  const oversized = selected.find((file) => file.size > MAX_IMPORT_FILE_SIZE);
  if (oversized) {
    ElMessage.warning(`${oversized.name} 超过大小限制，单文件最大 2 MB`);
    return;
  }
  const files = await Promise.all(selected.map(async (file) => ({ locale: file.name.replace(/\.json$/i, ""), content: await file.text() })));
  const response = await importI18nArtifact({ productId: selectedProductId.value, env: scope.env, version: scope.version, name: importName.value, defaultLocale: importDefaultLocale.value || undefined, outputFormat: "flat", files });
  importVisible.value = false;
  ElMessage.success("多语言配置导入成功");
  await loadArtifacts();
  await selectArtifact(response.data.data.artifact.id);
}

function addEntry() {
  const values = Object.fromEntries(locales.value.map((locale) => [locale, ""]));
  entries.value.unshift({ key: "", module: "", namespace: "", description: "", enabled: true, values });
}

async function saveCurrent() {
  if (!currentArtifact.value) return;
  saving.value = true;
  try {
    await updateI18nArtifact(currentArtifact.value.id, { name: editName.value, defaultLocale: defaultLocale.value, outputFormat: outputFormat.value, entries: entries.value });
    ElMessage.success("保存成功");
    await selectArtifact(currentArtifact.value.id);
  } finally {
    saving.value = false;
  }
}

async function refreshPreview() {
  if (!currentArtifact.value || !previewLocale.value) {
    previewText.value = "";
    return;
  }
  if (!readonly.value) {
    await updateI18nArtifact(currentArtifact.value.id, { name: editName.value, defaultLocale: defaultLocale.value, outputFormat: outputFormat.value, entries: entries.value });
  }
  const response = await previewI18nArtifact(currentArtifact.value.id, { locale: previewLocale.value, outputFormat: outputFormat.value, fallbackToDefault: true });
  previewText.value = response.data.data.jsonText;
}

async function exportCurrent() {
  if (!currentArtifact.value) return;
  const response = await exportI18nArtifact(currentArtifact.value.id, { format: "zip" });
  downloadBlob(response.data, "i18n.zip");
}

async function openPublish() {
  const defaults = (await getConfigPublishDefaults("i18n")).data.data;
  Object.assign(publishForm, { mode: defaults.mode ?? "git", repoUrl: defaults.repoUrl ?? "", branch: defaults.branch ?? "", filePath: defaults.filePath ?? "", username: defaults.username ?? "", password: "", host: defaults.host ?? "", port: defaults.port ?? 22, remoteDir: defaults.remoteDir ?? "", fallbackToDefault: true });
  publishVisible.value = true;
}

async function submitPublish() {
  if (!currentArtifact.value) return;
  await ElMessageBox.confirm("确认发布当前多语言配置吗？", "确认发布", { type: "warning" });
  publishing.value = true;
  try {
    await publishI18nArtifact(currentArtifact.value.id, publishForm);
    ElMessage.success("发布成功");
    publishVisible.value = false;
    await selectArtifact(currentArtifact.value.id);
  } finally {
    publishing.value = false;
  }
}

function downloadBlob(blob: Blob, fallbackName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fallbackName;
  link.click();
  URL.revokeObjectURL(url);
}
</script>

<style scoped lang="scss">
.i18n-page { display: flex; flex-direction: column; gap: 12px; }
.toolbar { display: flex; gap: 8px; align-items: center; padding: 12px; background: #fff; border: 1px solid var(--studio-border); border-radius: 8px; }
.field { width: 220px; }
.small-field { width: 120px; }
.workspace { display: grid; grid-template-columns: 240px minmax(0, 1fr) 340px; gap: 12px; min-height: 640px; }
.side-panel, .table-panel, .preview-panel { background: #fff; border: 1px solid var(--studio-border); border-radius: 8px; padding: 12px; min-height: 0; }
.artifact-item { width: 100%; border: 0; background: transparent; display: flex; flex-direction: column; gap: 4px; text-align: left; padding: 10px; border-radius: 6px; cursor: pointer; color: var(--studio-text); }
.artifact-item.active, .artifact-item:hover { background: #eef6ff; }
.artifact-item small { color: var(--studio-text-subtle); }
.meta-row { display: grid; grid-template-columns: 1fr 140px 120px auto; gap: 8px; align-items: center; margin-bottom: 8px; }
.locale-select { width: 140px; }
.preview-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.preview-panel pre { margin: 0; height: 590px; overflow: auto; background: #0f172a; color: #e5e7eb; padding: 12px; border-radius: 6px; font-family: Consolas, Monaco, monospace; font-size: 13px; }
.hidden-input { display: none; }
.full { width: 100%; }
</style>
