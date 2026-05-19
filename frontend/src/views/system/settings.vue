<template>
  <el-row :gutter="12">
    <el-col :span="24" :lg="14">
      <el-card class="page-card" header="系统设置">
        <el-form :model="form" label-width="160px">
          <el-form-item label="Workspace Root">
            <el-input v-model="form.workspaceRoot" />
          </el-form-item>
          <el-form-item label="Default GitLab Instance">
            <el-select v-model="form.defaultInstance" placeholder="选择默认实例">
              <el-option label="主 GitLab" value="main" />
              <el-option label="测试 GitLab" value="test" />
            </el-select>
          </el-form-item>
          <el-form-item label="Auto Sync On Open">
            <el-switch v-model="form.autoSync" />
          </el-form-item>
          <el-form-item label="Open With VSCode">
            <el-switch v-model="form.openVscode" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary">保存设置</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </el-col>

    <el-col :span="24" :lg="10">
      <el-card class="page-card" header="系统状态">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="Version">v0.2.0</el-descriptions-item>
          <el-descriptions-item label="Node Runtime">v22.x</el-descriptions-item>
          <el-descriptions-item label="Workspace Engine">local-only</el-descriptions-item>
        </el-descriptions>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup lang="ts">
import { reactive } from "vue";

const form = reactive({
  workspaceRoot: "D:/workspace",
  defaultInstance: "main",
  autoSync: true,
  openVscode: true,
});
</script>
