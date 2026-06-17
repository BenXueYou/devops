<template>
  <el-form label-width="92px">
    <el-form-item label="发布方式">
      <el-radio-group v-model="model.mode">
        <el-radio-button label="git">Git 仓库</el-radio-button>
        <el-radio-button label="scp">SCP 目录</el-radio-button>
      </el-radio-group>
    </el-form-item>
    <template v-if="model.mode === 'git'">
      <el-form-item label="仓库地址" required><el-input v-model="model.repoUrl" /></el-form-item>
      <el-form-item label="发布分支" required><el-input v-model="model.branch" /></el-form-item>
      <el-form-item label="目标路径"><el-input v-model="model.filePath" placeholder="单文件发布时可指定" /></el-form-item>
      <el-form-item label="Git账号"><el-input v-model="model.username" autocomplete="off" /></el-form-item>
      <el-form-item label="密码/令牌"><el-input v-model="model.password" type="password" show-password autocomplete="new-password" /></el-form-item>
    </template>
    <template v-else>
      <el-form-item label="远程主机" required><el-input v-model="model.host" /></el-form-item>
      <el-form-item label="端口"><el-input-number v-model="model.port" :min="1" :max="65535" /></el-form-item>
      <el-form-item label="远程目录" required><el-input v-model="model.remoteDir" /></el-form-item>
      <el-form-item label="用户名" required><el-input v-model="model.username" autocomplete="off" /></el-form-item>
      <el-form-item label="密码" required><el-input v-model="model.password" type="password" show-password autocomplete="new-password" /></el-form-item>
    </template>
  </el-form>
</template>

<script setup lang="ts">
import type { PublishTargetPayload } from "@/api/config";

const model = defineModel<PublishTargetPayload>({ required: true });
</script>
