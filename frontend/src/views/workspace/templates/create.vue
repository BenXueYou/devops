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
        <el-select v-model="form.namespace" placeholder="先选择命名空间" style="width: 100%" filterable>
          <el-option v-for="item in namespaceOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="Project Selection">
        <el-select
          v-model="form.projects"
          multiple
          placeholder="根据命名空间选择项目"
          style="width: 100%"
          :disabled="!form.namespace"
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
import { computed, onMounted, reactive, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { useRouter } from "vue-router";
import { useWorkspaceStore } from "@/stores/workspace";
import { getGitlabInstances, getGitlabProjects } from "@/api/gitlab";
import { useAsyncState } from "@/hooks/useAsyncState";
import type { GitlabProject } from "@/types/gitlab";

const router = useRouter();
const workspaceStore = useWorkspaceStore();
const { loading, run } = useAsyncState();

const projects = ref<GitlabProject[]>([]);
const gitInstanceId = ref<number | null>(null);

const form = reactive({
  name: "",
  description: "",
  namespace: "",
  projects: [] as string[],
  branchBinding: "develop",
});

const namespaceOptions = computed(() => {
  const set = new Set<string>();
  for (const item of projects.value) {
    set.add(getNamespace(item.pathWithNamespace));
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
});

const filteredProjects = computed(() => {
  if (!form.namespace) {
    return [];
  }
  return projects.value.filter((item) => getNamespace(item.pathWithNamespace) === form.namespace);
});

watch(
  () => form.namespace,
  () => {
    form.projects = [];
  },
);

function getNamespace(pathWithNamespace: string): string {
  const parts = pathWithNamespace.split("/").filter(Boolean);
  if (parts.length <= 1) {
    return "(无命名空间)";
  }
  return parts.slice(0, -1).join("/");
}

onMounted(async () => {
  await run(async () => {
    const [instances, projectList] = await Promise.all([getGitlabInstances(), getGitlabProjects()]);
    gitInstanceId.value = instances.length ? Number(instances[0].id) : null;
    projects.value = projectList;
  });
});

async function submit() {
  if (!gitInstanceId.value) {
    ElMessage.error("未找到可用 GitLab 实例");
    return;
  }

  if (!form.namespace) {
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
