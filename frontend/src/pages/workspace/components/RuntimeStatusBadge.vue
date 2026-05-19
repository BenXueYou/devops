<template>
  <el-tag :type="tagType">{{ status }}</el-tag>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { RuntimeTaskStatus } from "../types";

const props = defineProps<{
  status: RuntimeTaskStatus;
}>();

const tagType = computed(() => {
  if (props.status === "validated" || props.status === "success") {
    return "success";
  }

  if (props.status === "failed" || props.status === "cancelled") {
    return "danger";
  }

  if (props.status === "running" || props.status === "queued") {
    return "warning";
  }

  return "info";
});
</script>
