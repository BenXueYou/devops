import { defineStore } from "pinia";
import {
  cleanupRuntimeTask,
  deleteRuntimeTask,
  getRuntimeTaskDetail,
  getRuntimeTaskLogs,
  getRuntimeTaskTimeline,
  getRuntimeTasks,
  retryRuntimeTask,
} from "@/api/runtime";
import type { RuntimeTask, RuntimeTimelineEvent } from "@/types/runtime";

interface RuntimeState {
  tasks: RuntimeTask[];
  currentTask: RuntimeTask | null;
  timeline: RuntimeTimelineEvent[];
  logs: string[];
}

export const useRuntimeStore = defineStore("runtime", {
  state: (): RuntimeState => ({
    tasks: [],
    currentTask: null,
    timeline: [],
    logs: [],
  }),
  actions: {
    async fetchTasks() {
      this.tasks = await getRuntimeTasks();
    },
    async fetchTaskDetail(id: string) {
      const [task, timeline, logs] = await Promise.all([
        getRuntimeTaskDetail(id),
        getRuntimeTaskTimeline(id),
        getRuntimeTaskLogs(id),
      ]);
      this.currentTask = task;
      this.timeline = timeline;
      this.logs = logs;
    },
    async retryTask(id: string) {
      await retryRuntimeTask(id);
      await this.fetchTasks();
    },
    async cleanupTask(id: string) {
      await cleanupRuntimeTask(id);
      await this.fetchTasks();
    },
    async removeTask(id: string) {
      await deleteRuntimeTask(id);
      await this.fetchTasks();
    },
  },
});
