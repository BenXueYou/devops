<template>
  <el-steps :active="activeIndex" finish-status="success" simple>
    <el-step v-for="stage in stages" :key="stage" :title="formatStage(stage)" />
  </el-steps>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { RuntimeTaskProgress } from "../types";

const props = defineProps<{
  currentProgress: RuntimeTaskProgress;
}>();

const stages: RuntimeTaskProgress[] = ["queued", "preparing", "cloning", "checkout", "completed"];

const activeIndex = computed(() => {
  if (props.currentProgress === "failed") {
    return stages.length;
  }

  const index = stages.indexOf(props.currentProgress);
  return index >= 0 ? index + 1 : 1;
});

function formatStage(stage: RuntimeTaskProgress): string {
  if (stage === "queued") {
    return "Queued";
  }

  if (stage === "preparing") {
    return "Preparing";
  }

  if (stage === "cloning") {
    return "Cloning";
  }

  if (stage === "checkout") {
    return "Checkout";
  }

  if (stage === "completed") {
    return "Completed";
  }

  return "Failed";
}
</script>
