<template>
  <el-card class="page-card" v-loading="loading">
    <template #header>
      <div class="card-header">
        <span>Template Create</span>
        <el-button @click="router.push('/workspace/templates')">返回列表</el-button>
      </div>
    </template>

    <el-form :model="form" label-width="130px">
      <el-form-item label="Template Name">
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="Description">
        <el-input v-model="form.description" type="textarea" />
      </el-form-item>
      <el-form-item label="Group Selection">
        <el-select
          v-model="form.namespaceId"
          placeholder="先选择命名空间"
          style="width: 100%"
          filterable
          :loading="namespaceLoading"
        >
          <el-option v-for="item in namespaceOptions" :key="item.id" :label="item.fullPath" :value="item.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="Project Selection">
        <el-select
          v-model="form.projects"
          multiple
          placeholder="根据命名空间选择项目"
          style="width: 100%"
          :disabled="!form.namespaceId"
          :loading="projectLoading"
          filterable
        >
          <el-option
            v-for="item in filteredProjects"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="Branch Binding">
        <el-input v-model="form.branchBinding" placeholder="develop / release/*" />
      </el-form-item>
      <el-form-item>
        <el-space>
          <el-button type="primary" @click="submit">保存模板</el-button>
          <el-button @click="router.push('/workspace/templates')">取消</el-button>
        </el-space>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { useRouter } from "vue-router";
import { useWorkspaceStore } from "@/stores/workspace";
import { getGitlabInstances, getNamespaces, getProjects } from "@/api/gitlab";
import { useAsyncState } from "@/hooks/useAsyncState";
import type { GitlabProject } from "@/types/gitlab";
import { unwrapApiData } from "@/api/http";

const router = useRouter();
const workspaceStore = useWorkspaceStore();
const { loading, run } = useAsyncState();

const projects = ref<GitlabProject[]>([]);
const namespaceOptions = ref<Array<{ id: number; name: string; fullPath: string }>>([]);
const gitInstanceId = ref<number | null>(null);
const namespaceLoading = ref(false);
const projectLoading = ref(false);

const form = reactive({
  name: "",
  description: "",
  namespaceId: null as number | null,
  projects: [] as string[],
  branchBinding: "develop",
});

const filteredProjects = projects;

watch(
  () => form.namespaceId,
  async () => {
    form.projects = [];
    await loadProjects();
  },
);

onMounted(async () => {
  await run(async () => {
    const instances = await getGitlabInstances();
    gitInstanceId.value = instances.length ? Number(instances[0].id) : null;
    await loadNamespaces();
  });
});

async function loadNamespaces() {
  if (!gitInstanceId.value) {
    namespaceOptions.value = [];
    return;
  }

  namespaceLoading.value = true;
  try {
    const pageSize = 100;
    let page = 1;
    const rows: Array<{ id: number; name: string; fullPath: string }> = [];

    while (true) {
      const response = await getNamespaces({ instanceId: gitInstanceId.value, page, pageSize });
      const result = unwrapApiData(response.data);
      rows.push(...result.items);

      if (result.items.length < pageSize || rows.length >= result.total) {
        break;
      }
      page += 1;
    }

    namespaceOptions.value = rows.sort((a, b) => a.fullPath.localeCompare(b.fullPath));
  } finally {
    namespaceLoading.value = false;
  }
}

async function loadProjects() {
  if (!gitInstanceId.value || !form.namespaceId) {
    projects.value = [];
    return;
  }

  projectLoading.value = true;
  try {
    const pageSize = 100;
    let page = 1;
    const rows: GitlabProject[] = [];

    while (true) {
      const response = await getProjects({
        instanceId: gitInstanceId.value,
        namespaceId: form.namespaceId,
        page,
        pageSize,
      });
      const result = unwrapApiData(response.data);
      rows.push(
        ...result.items.map((item) => ({
          id: String(item.id),
          name: item.name,
          pathWithNamespace: item.pathWithNamespace || item.name,
          defaultBranch: item.defaultBranch,
          visibility: item.visibility,
          updatedAt: item.updatedAt || item.lastActivityAt || "-",
        })),
      );

      if (result.items.length < pageSize || rows.length >= result.total) {
        break;
      }
      page += 1;
    }

    projects.value = rows;
  } finally {
    projectLoading.value = false;
  }
}

async function submit() {
  if (!gitInstanceId.value) {
    ElMessage.error("未找到可用 GitLab 实例");
    return;
  }

  if (!form.namespaceId) {
    ElMessage.warning("请先选择命名空间");
    return;
  }

  if (!form.projects.length) {
    ElMessage.warning("请至少选择一个项目");
    return;
  }

  const selectedProjects = projects.value.filter((item) => form.projects.includes(item.id));

  await workspaceStore.submitTemplate({
    name: form.name,
    description: form.description,
    gitInstanceId: gitInstanceId.value,
    branchBinding: form.branchBinding,
    projects: selectedProjects.map((item) => ({
      projectId: Number(item.id),
      projectName: item.name,
      branch: form.branchBinding || item.defaultBranch || "develop",
      refType: "branch",
    })),
  });
  ElMessage.success("模板已保存");
  router.push("/workspace/templates");
}
</script>

<style scoped lang="scss">
.card-header {
  display: flex;
  justify-content: space-between;
}
</style>
