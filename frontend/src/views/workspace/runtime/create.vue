<template>
  <div class="runtime-create-page">
    <el-card class="page-card" v-loading="loading">
      <el-steps :active="activeStep" align-center>
        <el-step title="Step1 选择 Blueprint" />
        <el-step title="Step2 Preview Runtime Plan" />
        <el-step title="Step3 Validation" />
        <el-step title="Step4 Execute" />
      </el-steps>
    </el-card>

    <el-card class="page-card" v-if="activeStep === 0" header="选择 Blueprint">
      <el-table
        ref="templateTableRef"
        :data="workspaceStore.templates"
        @row-click="selectTemplate"
        @current-change="handleCurrentChange"
        highlight-current-row
      >
        <el-table-column label="选择" width="70" align="center">
          <template #default="scope">
            <el-radio :model-value="selectedTemplateId" :label="scope.row.id" @change="selectTemplate(scope.row)">
              <span></span>
            </el-radio>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="模板名称" min-width="180" />
        <el-table-column prop="projectCount" label="项目数" width="100" />
        <el-table-column prop="branchBinding" label="分支绑定" width="140" />
      </el-table>
    </el-card>

    <el-card class="page-card" v-if="activeStep === 1" header="Preview Runtime Plan">
      <el-alert type="info" show-icon :closable="false" title="根据模板项目选择 Branch/Tag，后续将按选择执行 clone/checkout。" />
      <el-table :data="projectSelections" style="margin-top: 12px" row-key="projectId">
        <el-table-column prop="projectName" label="Project" min-width="220" />
        <el-table-column label="Ref Type" width="140">
          <template #default="scope">
            <el-select v-model="scope.row.refType" style="width: 120px" @change="onRefTypeChange(scope.row)">
              <el-option label="branch" value="branch" />
              <el-option label="tag" value="tag" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="Branch/Tag" min-width="260">
          <template #default="scope">
            <el-select
              v-model="scope.row.refName"
              style="width: 100%"
              filterable
              clearable
              placeholder="请选择 branch/tag"
            >
              <el-option
                v-for="name in getRefOptions(scope.row)"
                :key="`${scope.row.projectId}-${scope.row.refType}-${name}`"
                :label="name"
                :value="name"
              />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="Action" width="220">
          <template #default="scope">
            <el-tag type="info">clone + checkout {{ scope.row.refType }}</el-tag>
          </template>
        </el-table-column>
      </el-table>

      <el-alert
        v-if="runtimePlanRootDir"
        style="margin-top: 12px"
        type="success"
        show-icon
        :closable="false"
        :title="`Workspace Root: ${runtimePlanRootDir}`"
      />
      <el-alert
        v-if="planLoadError"
        style="margin-top: 12px"
        type="warning"
        show-icon
        :closable="false"
        :title="planLoadError"
      />
    </el-card>

    <el-card class="page-card" v-if="activeStep === 2" header="Validation" v-loading="validating">
      <el-alert
        :title="validationResult?.valid ? '后端校验通过，可继续执行 Runtime。' : '后端校验未通过，请修正后重试。'"
        :type="validationResult?.valid ? 'success' : 'error'"
        :closable="false"
        show-icon
      />

      <el-table
        v-if="validationRows.length"
        style="margin-top: 12px"
        :data="validationRows"
        border
        size="small"
      >
        <el-table-column prop="level" label="Level" width="120" />
        <el-table-column prop="code" label="Code" width="220" />
        <el-table-column prop="message" label="Message" min-width="360" />
      </el-table>
    </el-card>

    <el-card class="page-card" v-if="activeStep === 3" header="Execute">
      <el-result icon="success" title="准备执行 Runtime" sub-title="确认后将创建 Runtime Task 并进入任务列表">
        <template #extra>
          <el-button type="primary" :loading="executing" @click="execute">开始执行</el-button>
        </template>
      </el-result>
    </el-card>

    <el-card class="page-card footer-card">
      <el-space>
        <el-button :disabled="activeStep === 0 || loading || validating || executing" @click="prevStep">上一步</el-button>
        <el-button type="primary" :disabled="activeStep === 3 || loading || validating || executing" @click="nextStep">下一步</el-button>
      </el-space>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import { useRouter } from "vue-router";
import {
  executeRuntime,
  generateRuntimePlan,
  validateRuntimePlan,
  type RuntimeValidationResult,
} from "@/api/runtime";
import { getGitlabInstances, getGitlabProjectBranches, getGitlabProjectTags } from "@/api/gitlab";
import { useWorkspaceStore } from "@/stores/workspace";

interface ProjectSelectionRow {
  projectId: number;
  projectName: string;
  refType: "branch" | "tag";
  refName: string;
  branchOptions: string[];
  tagOptions: string[];
}

const router = useRouter();
const workspaceStore = useWorkspaceStore();
const activeStep = ref(0);
const selectedTemplateId = ref("");
const templateTableRef = ref<any>(null);
const loading = ref(false);
const validating = ref(false);
const executing = ref(false);
const runtimePlanRootDir = ref("");
const planLoadError = ref("");
const projectSelections = ref<ProjectSelectionRow[]>([]);
const validationResult = ref<RuntimeValidationResult | null>(null);

const validationRows = computed(() => {
  if (!validationResult.value) {
    return [] as Array<{ level: string; code: string; message: string }>;
  }

  return [
    ...validationResult.value.errors.map((item) => ({ level: "ERROR", code: item.code, message: item.message })),
    ...validationResult.value.warnings.map((item) => ({ level: "WARNING", code: item.code, message: item.message })),
    ...validationResult.value.infos.map((item) => ({ level: "INFO", code: item.code, message: item.message })),
  ];
});

onMounted(async () => {
  loading.value = true;
  try {
    await workspaceStore.fetchTemplates();
  } finally {
    loading.value = false;
  }
});

async function selectTemplate(row: { id: string }) {
  if (!row?.id || selectedTemplateId.value === row.id) {
    return;
  }

  selectedTemplateId.value = row.id;
  await nextTick();
  templateTableRef.value?.setCurrentRow?.(row);

  loading.value = true;
  try {
    await loadTemplateDetails(row.id);
    await refreshRuntimePlan();
  } finally {
    loading.value = false;
  }
}

function handleCurrentChange(row: { id: string } | undefined) {
  if (!row?.id || selectedTemplateId.value === row.id) {
    return;
  }
  void selectTemplate(row);
}

function getRefOptions(row: ProjectSelectionRow) {
  return row.refType === "branch" ? row.branchOptions : row.tagOptions;
}

function onRefTypeChange(row: ProjectSelectionRow) {
  const options = getRefOptions(row);
  row.refName = options[0] || "";
}

async function loadTemplateDetails(templateId: string) {
  await workspaceStore.fetchTemplateDetail(templateId);
  const template = workspaceStore.currentTemplate;
  if (!template) {
    projectSelections.value = [];
    return;
  }

  const instances = await getGitlabInstances();
  const activeInstanceId = instances[0] ? Number(instances[0].id) : undefined;
  const branchRequests = new Map<number, Promise<string[]>>();
  const tagRequests = new Map<number, Promise<string[]>>();

  const loadBranches = (projectId: number) => {
    if (!activeInstanceId) {
      return Promise.resolve([]);
    }
    if (!branchRequests.has(projectId)) {
      branchRequests.set(projectId, getGitlabProjectBranches(projectId, activeInstanceId).catch(() => []));
    }
    return branchRequests.get(projectId)!;
  };

  const loadTags = (projectId: number) => {
    if (!activeInstanceId) {
      return Promise.resolve([]);
    }
    if (!tagRequests.has(projectId)) {
      tagRequests.set(projectId, getGitlabProjectTags(projectId, activeInstanceId).catch(() => []));
    }
    return tagRequests.get(projectId)!;
  };

  const selectionRows = await Promise.all(
    template.projects.map(async (project) => {
      const [branches, tags]: [string[], string[]] = await Promise.all([
        loadBranches(project.projectId),
        loadTags(project.projectId),
      ]);

      const branchOptions = branches.length ? branches : [project.branch || "develop"];
      const tagOptions = tags;
      const branchFromTemplate = project.branch || branchOptions[0] || "develop";
      const refType: "branch" | "tag" = project.refType || (tagOptions.includes(branchFromTemplate) ? "tag" : "branch");
      const refName =
        refType === "tag"
          ? branchFromTemplate
          : branchOptions.includes(branchFromTemplate)
            ? branchFromTemplate
            : branchOptions[0] || "";

      return {
        projectId: project.projectId,
        projectName: project.projectName,
        refType,
        refName,
        branchOptions,
        tagOptions,
      } as ProjectSelectionRow;
    }),
  );

  projectSelections.value = selectionRows;
}

async function refreshRuntimePlan() {
  if (!selectedTemplateId.value) {
    runtimePlanRootDir.value = "";
    return;
  }

  try {
    const plan = await generateRuntimePlan({ templateId: selectedTemplateId.value });
    runtimePlanRootDir.value = plan.rootDir;
    planLoadError.value = "";
  } catch (error) {
    runtimePlanRootDir.value = "";
    planLoadError.value = error instanceof Error ? error.message : "加载 Runtime Plan 失败";
  }
}

async function syncProjectSelectionsToTemplate() {
  debugger;
  const template = workspaceStore.currentTemplate;
  if (!template) {
    throw new Error("未找到模板详情");
  }

  await workspaceStore.submitTemplate({
    id: selectedTemplateId.value,
    projects: projectSelections.value.map((item) => ({
      projectId: item.projectId,
      projectName: item.projectName,
      branch: item.refName,
      refType: item.refType,
    })),
  });
}

async function nextStep() {
  debugger;
  if (activeStep.value === 0) {
    if (!selectedTemplateId.value) {
      ElMessage.warning("请先单选一个 Blueprint");
      return;
    }

    if (!workspaceStore.templates.some((item) => item.id === selectedTemplateId.value)) {
      ElMessage.warning("当前选择无效，请重新选择 Blueprint");
      return;
    }

    activeStep.value = 1;
    return;
  }

  if (activeStep.value === 1) {
    if (!projectSelections.value.length) {
      ElMessage.warning("模板没有可执行项目");
      return;
    }

    if (projectSelections.value.some((item) => !item.refName)) {
      ElMessage.warning("请为每个项目选择 Branch/Tag");
      return;
    }

    loading.value = true;
    validating.value = true;
    try {
      await syncProjectSelectionsToTemplate();
      await refreshRuntimePlan();
      debugger;
      validationResult.value = await validateRuntimePlan({ templateId: selectedTemplateId.value });
      activeStep.value = 2;
    } finally {
      validating.value = false;
      loading.value = false;
    }
    return;
  }

  if (activeStep.value === 2) {
    if (!validationResult.value?.valid) {
      ElMessage.error("校验未通过，无法进入执行步骤");
      return;
    }
    activeStep.value = 3;
  }
}

function prevStep() {
  if (activeStep.value > 0) {
    activeStep.value -= 1;
  }
}

async function execute() {
  if (!selectedTemplateId.value) {
    ElMessage.warning("请先选择模板");
    return;
  }

  executing.value = true;
  try {
    const result = await executeRuntime({ templateId: selectedTemplateId.value });
    ElMessage.success(`Runtime 已提交，任务 ID: ${result.taskId}`);
    router.push("/workspace/runtime/tasks");
  } finally {
    executing.value = false;
  }
}
</script>

<style scoped lang="scss">
.runtime-create-page {
  display: grid;
  gap: 12px;
}

.footer-card {
  position: sticky;
  bottom: 12px;
}
</style>
