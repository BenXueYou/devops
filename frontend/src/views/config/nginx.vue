<template>
  <section class="config-artifact-page">
    <div class="toolbar">
      <el-select v-model="selectedProductId" class="field" placeholder="产品项目" @change="loadArtifacts">
        <el-option v-for="product in products" :key="product.id" :label="product.name" :value="product.id" />
      </el-select>
      <el-input v-model="scope.env" class="small-field" placeholder="环境" />
      <el-input v-model="scope.version" class="small-field" placeholder="版本" />
      <el-button type="primary" @click="openImport">导入</el-button>
      <el-button :disabled="!currentArtifact || readonly" :loading="saving" @click="saveCurrent">保存</el-button>
      <el-button :disabled="!currentArtifact" @click="validateCurrent">校验</el-button>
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

      <main class="editor-panel">
        <div v-if="currentArtifact" class="meta-row">
          <el-input v-model="editName" placeholder="配置名称" :disabled="readonly" />
          <el-tag :type="currentArtifact.status === 'draft' ? 'warning' : 'success'">{{ currentArtifact.status }}</el-tag>
        </div>
        <div v-if="files.length" class="file-tabs">
          <el-tabs v-model="activeFilePath">
            <el-tab-pane v-for="file in files" :key="file.filePath" :name="file.filePath" :label="file.filePath" />
          </el-tabs>
        </div>
        <el-input
          v-if="activeFile"
          v-model="activeFile.content"
          class="code-editor"
          type="textarea"
          :rows="24"
          resize="none"
          spellcheck="false"
          :disabled="readonly"
        />
        <el-empty v-else description="导入 Nginx 配置后开始编辑" />
      </main>

      <aside class="result-panel">
        <h3>校验结果</h3>
        <el-alert v-if="validation && validation.valid" type="success" title="配置校验通过" :closable="false" />
        <el-scrollbar v-else-if="validation">
          <div v-for="(item, index) in validation.errors" :key="index" class="issue">
            <el-tag size="small" :type="item.severity === 'error' ? 'danger' : 'warning'">{{ item.severity }}</el-tag>
            <span>{{ item.filePath }}{{ item.line ? `:${item.line}` : "" }} {{ item.message }}</span>
          </div>
        </el-scrollbar>
        <el-empty v-else description="暂无校验结果" />
      </aside>
    </div>

    <input ref="fileInputRef" class="hidden-input" type="file" accept=".conf,.nginx,.txt" multiple @change="handleImportFiles" />

    <el-dialog v-model="importVisible" title="导入 Nginx 配置" width="520px">
      <el-form label-width="88px">
        <el-form-item label="产品项目" required>
          <el-select v-model="selectedProductId" class="full" placeholder="产品项目">
            <el-option v-for="product in products" :key="product.id" :label="product.name" :value="product.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="环境" required><el-input v-model="scope.env" placeholder="dev / test / prod" /></el-form-item>
        <el-form-item label="版本" required><el-input v-model="scope.version" placeholder="例如 1.0.0" /></el-form-item>
        <el-form-item label="配置名称"><el-input v-model="importName" placeholder="Nginx 配置" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="importVisible = false">取消</el-button>
        <el-button type="primary" @click="fileInputRef?.click()">选择文件</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="publishVisible" title="发布 Nginx 配置" width="640px">
      <PublishForm v-model="publishForm" />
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
  exportNginxArtifact,
  getConfigPublishDefaults,
  getNginxArtifact,
  getNginxArtifacts,
  getProducts,
  importNginxArtifact,
  publishNginxArtifact,
  updateNginxArtifact,
  validateNginxArtifact,
  type ConfigArtifact,
  type ConfigArtifactFile,
  type PublishTargetPayload,
} from "@/api/config";
import type { ConfigProduct } from "./types";
import PublishForm from "./components/PublishForm.vue";

const MAX_IMPORT_FILE_SIZE = 2 * 1024 * 1024;

const products = ref<ConfigProduct[]>([]);
const artifacts = ref<ConfigArtifact[]>([]);
const files = ref<ConfigArtifactFile[]>([]);
const currentArtifact = ref<ConfigArtifact | null>(null);
const selectedProductId = ref<number | null>(null);
const scope = reactive({ env: "dev", version: "1.0.0" });
const editName = ref("");
const activeFilePath = ref("");
const saving = ref(false);
const publishing = ref(false);
const importVisible = ref(false);
const publishVisible = ref(false);
const importName = ref("Nginx 配置");
const fileInputRef = ref<HTMLInputElement | null>(null);
const validation = ref<{ valid: boolean; errors: Array<{ filePath?: string; line?: number; message: string; severity: "error" | "warning" }> } | null>(null);
const publishForm = reactive<PublishTargetPayload>({ mode: "git", repoUrl: "", branch: "", filePath: "", username: "", password: "", host: "", port: 22, remoteDir: "" });

const readonly = computed(() => currentArtifact.value?.status !== "draft");
const activeFile = computed(() => files.value.find((file) => file.filePath === activeFilePath.value));

onMounted(async () => {
  const productResponse = await getProducts();
  products.value = productResponse.data.data;
  selectedProductId.value = products.value[0]?.id ?? null;
  await loadArtifacts();
});

async function loadArtifacts() {
  const response = await getNginxArtifacts({ productId: selectedProductId.value || undefined });
  artifacts.value = response.data.data;
  if (!currentArtifact.value && artifacts.value.length) {
    await selectArtifact(artifacts.value[0].id);
  }
}

async function selectArtifact(id: number) {
  const response = await getNginxArtifact(id);
  currentArtifact.value = response.data.data.artifact;
  files.value = response.data.data.files;
  editName.value = currentArtifact.value.name;
  activeFilePath.value = files.value[0]?.filePath ?? "";
  validation.value = null;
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
  const importFiles = await Promise.all(selected.map(async (file) => ({ filePath: file.name, content: await file.text() })));
  const response = await importNginxArtifact({ productId: selectedProductId.value, env: scope.env, version: scope.version, name: importName.value, files: importFiles });
  importVisible.value = false;
  ElMessage.success("Nginx 配置导入成功");
  await loadArtifacts();
  await selectArtifact(response.data.data.artifact.id);
}

async function saveCurrent() {
  if (!currentArtifact.value) return;
  saving.value = true;
  try {
    await updateNginxArtifact(currentArtifact.value.id, { name: editName.value, files: files.value.map((file) => ({ id: file.id, filePath: file.filePath, content: file.content })) });
    ElMessage.success("保存成功");
    await selectArtifact(currentArtifact.value.id);
  } finally {
    saving.value = false;
  }
}

async function validateCurrent() {
  if (!currentArtifact.value) return;
  if (!readonly.value) await saveCurrent();
  const response = await validateNginxArtifact(currentArtifact.value.id);
  validation.value = response.data.data;
}

async function exportCurrent() {
  if (!currentArtifact.value) return;
  const response = await exportNginxArtifact(currentArtifact.value.id);
  downloadBlob(response.data, "nginx-config");
}

async function openPublish() {
  const defaults = (await getConfigPublishDefaults("nginx")).data.data;
  Object.assign(publishForm, { mode: defaults.mode ?? "git", repoUrl: defaults.repoUrl ?? "", branch: defaults.branch ?? "", filePath: defaults.filePath ?? "", username: defaults.username ?? "", password: "", host: defaults.host ?? "", port: defaults.port ?? 22, remoteDir: defaults.remoteDir ?? "" });
  publishVisible.value = true;
}

async function submitPublish() {
  if (!currentArtifact.value) return;
  await ElMessageBox.confirm("确认发布当前 Nginx 配置吗？", "确认发布", { type: "warning" });
  publishing.value = true;
  try {
    await publishNginxArtifact(currentArtifact.value.id, publishForm);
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
.config-artifact-page { display: flex; flex-direction: column; gap: 12px; }
.toolbar { display: flex; gap: 8px; align-items: center; padding: 12px; background: #fff; border: 1px solid var(--studio-border); border-radius: 8px; }
.field { width: 220px; }
.small-field { width: 120px; }
.workspace { display: grid; grid-template-columns: 240px minmax(0, 1fr) 300px; gap: 12px; min-height: 640px; }
.side-panel, .editor-panel, .result-panel { background: #fff; border: 1px solid var(--studio-border); border-radius: 8px; padding: 12px; min-height: 0; }
.artifact-item { width: 100%; border: 0; background: transparent; display: flex; flex-direction: column; gap: 4px; text-align: left; padding: 10px; border-radius: 6px; cursor: pointer; color: var(--studio-text); }
.artifact-item.active, .artifact-item:hover { background: #eef6ff; }
.artifact-item small { color: var(--studio-text-subtle); }
.meta-row { display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: center; margin-bottom: 8px; }
.file-tabs { margin-bottom: 8px; }
.code-editor :deep(textarea) { font-family: Consolas, Monaco, monospace; line-height: 1.6; }
.issue { display: flex; gap: 8px; align-items: flex-start; padding: 8px 0; border-bottom: 1px solid var(--studio-border); }
.hidden-input { display: none; }
.full { width: 100%; }
</style>
