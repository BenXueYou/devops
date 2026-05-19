<template>
  <el-card>
    <template #header>
      <span>Task Event Timeline</span>
    </template>

    <el-empty v-if="!events.length" description="暂无 Runtime Event" />

    <el-timeline v-else>
      <el-timeline-item
        v-for="event in events"
        :key="event.id"
        :type="eventTypeToColor(event.eventType)"
        :timestamp="event.createdAt"
      >
        <div class="event-row">
          <strong>{{ event.eventType }}</strong>
          <el-tag v-if="event.progress" size="small" type="warning">{{ event.progress }}</el-tag>
          <span>{{ event.message }}</span>
        </div>
      </el-timeline-item>
    </el-timeline>
  </el-card>
</template>

<script setup lang="ts">
import type { RuntimeTaskEvent, RuntimeTaskEventType } from "../types";

defineProps<{
  events: RuntimeTaskEvent[];
}>();

function eventTypeToColor(type: RuntimeTaskEventType): "primary" | "success" | "warning" | "danger" | "info" {
  if (
    [
      "TASK_COMPLETED",
      "VALIDATION_PASSED",
      "ENVIRONMENT_VALIDATED",
      "WORKSPACE_CREATED",
      "WORKSPACE_CLEANED",
      "WORKSPACE_REOPENED",
      "WORKSPACE_OPENED",
      "TERMINAL_OPENED",
      "WORKSPACE_SYNC_COMPLETED",
      "CLONE_RETRY_SUCCESS",
    ].includes(
      type,
    )
  ) {
    return "success";
  }

  if (
    ["TASK_FAILED", "VALIDATION_FAILED", "TASK_CANCELLED", "ENVIRONMENT_VALIDATION_FAILED", "SAFE_DELETE_BLOCKED", "WORKSPACE_SYNC_FAILED"].includes(
      type,
    )
  ) {
    return "danger";
  }

  if (["TASK_STARTED", "TASK_QUEUED", "TASK_RETRYING", "TASK_PROGRESS", "CLONE_RETRYING", "WORKSPACE_SYNC_STARTED"].includes(type)) {
    return "warning";
  }

  return "info";
}
</script>

<style scoped>
.event-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
</style>
