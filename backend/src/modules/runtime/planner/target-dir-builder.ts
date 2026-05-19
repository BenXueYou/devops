import { Injectable } from "@nestjs/common";
import * as path from "path";

@Injectable()
export class TargetDirBuilder {
  buildTaskRoot(taskId: number, workspaceSlug?: string): string {
    const slug = workspaceSlug?.trim() || "workspace";
    return path.resolve("workspace", "runtime", `task-${taskId}`, slug);
  }

  buildWorkspaceSlug(workspaceName: string): string {
    const raw = workspaceName.trim();
    const normalized = raw
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    if (normalized) {
      return normalized.slice(0, 80);
    }

    const fallback = Array.from(raw)
      .map((ch) => {
        const ascii = ch.toLowerCase().replace(/[^a-z0-9]/g, "");
        if (ascii) {
          return ascii;
        }
        const code = ch.codePointAt(0);
        return code ? `u${code.toString(16)}` : "";
      })
      .filter(Boolean)
      .join("-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    return (fallback || "workspace").slice(0, 80);
  }

  build(projectName: string): string {
    const safeName = projectName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    return safeName || "project";
  }
}