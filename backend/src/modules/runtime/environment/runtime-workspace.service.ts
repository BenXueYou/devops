import { BadRequestException, Injectable } from "@nestjs/common";
import { access, mkdir, rm } from "fs/promises";
import * as path from "path";
import { constants as fsConstants } from "fs";

@Injectable()
export class RuntimeWorkspaceService {
  private readonly runtimeRoot = path.resolve("workspace/runtime");

  getRuntimeRoot(): string {
    return this.runtimeRoot;
  }

  getTaskRoot(taskId: number): string {
    return path.join(this.runtimeRoot, `task-${taskId}`);
  }

  validateTaskRootPath(taskId: number, targetPath: string): void {
    this.assertPathNotDangerous(targetPath);
    const normalized = path.resolve(targetPath);
    const taskRoot = this.getTaskRoot(taskId);
    const relative = path.relative(taskRoot, normalized);
    const insideTaskRoot = relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
    if (!insideTaskRoot) {
      throw new BadRequestException(`runtime task root must be inside ${taskRoot}, got ${normalized}`);
    }
  }

  isInsideTaskRoot(taskId: number, targetPath: string): boolean {
    const normalized = path.resolve(targetPath);
    const taskRoot = this.getTaskRoot(taskId);
    const relative = path.relative(taskRoot, normalized);
    return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
  }

  async ensureRuntimeRootWritable(): Promise<void> {
    await mkdir(this.runtimeRoot, { recursive: true });
    await access(this.runtimeRoot, fsConstants.W_OK);
  }

  async ensureTaskWorkspace(taskId: number): Promise<string> {
    const taskRoot = this.getTaskRoot(taskId);
    await mkdir(taskRoot, { recursive: true });
    return taskRoot;
  }

  async safeRemoveDirectory(taskId: number, targetPath: string): Promise<void> {
    this.assertPathNotDangerous(targetPath);
    const normalized = path.resolve(targetPath);
    if (!this.isInsideRuntimeRoot(normalized)) {
      throw new BadRequestException(`unsafe delete blocked: ${normalized}`);
    }

    if (!this.isInsideTaskRoot(taskId, normalized)) {
      throw new BadRequestException(`unsafe delete blocked for task-${taskId}: ${normalized}`);
    }

    await rm(normalized, { recursive: true, force: true });
  }

  private isInsideRuntimeRoot(targetPath: string): boolean {
    const relative = path.relative(this.runtimeRoot, targetPath);
    return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
  }

  private assertPathNotDangerous(targetPath: string): void {
    if (!targetPath || !targetPath.trim()) {
      throw new BadRequestException("path is empty");
    }

    const rawLower = targetPath.trim().toLowerCase();
    if (["/", "/usr", "/etc"].includes(rawLower) || rawLower.startsWith("/usr/") || rawLower.startsWith("/etc/")) {
      throw new BadRequestException(`dangerous system path: ${targetPath}`);
    }

    const segments = targetPath.replace(/\\/g, "/").split("/");
    if (segments.includes("..")) {
      throw new BadRequestException(`path traversal is not allowed: ${targetPath}`);
    }

    const normalized = path.resolve(targetPath);
    const parsed = path.parse(normalized);

    if (normalized === parsed.root) {
      throw new BadRequestException(`dangerous root path: ${normalized}`);
    }

    const lowered = normalized.toLowerCase();
    const deniedPrefixes = ["/usr", "/etc", "/bin", "/sbin", "c:\\windows", "c:\\program files", "c:\\users"];
    if (deniedPrefixes.some((prefix) => lowered.startsWith(prefix))) {
      throw new BadRequestException(`dangerous system path: ${normalized}`);
    }

  }
}
