import type { CiBuildTask } from "@/api/gitlab";

export function taskStatusTag(status: CiBuildTask["status"]) {
  if (status === "success") return "success";
  if (status === "failed" || status === "partial") return "danger";
  if (status === "running") return "warning";
  return "info";
}

export function taskStatusText(status: CiBuildTask["status"]) {
  const labels: Record<CiBuildTask["status"], string> = {
    pending: "待触发",
    running: "运行中",
    success: "成功",
    failed: "失败",
    partial: "部分失败",
  };
  return labels[status] || status;
}

export function pipelineStatusTag(status: string) {
  if (status === "success") return "success";
  if (status === "failed" || status === "canceled") return "danger";
  if (["running", "pending", "created", "preparing", "waiting_for_resource", "manual", "scheduled"].includes(status)) {
    return "warning";
  }
  return "info";
}

export function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString() : "-";
}
