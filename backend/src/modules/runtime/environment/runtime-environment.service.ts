import { Injectable } from "@nestjs/common";
import { statfs } from "fs/promises";
import * as path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { GitInstanceService } from "../../git/services/git-instance.service";
import { GitProviderFactory } from "../../git/services/git-provider.factory";
import { RuntimeWorkspaceService } from "./runtime-workspace.service";

const execFileAsync = promisify(execFile);

export interface RuntimeEnvironmentValidationResult {
  valid: boolean;
  warnings: string[];
  errors: string[];
}

@Injectable()
export class RuntimeEnvironmentService {
  constructor(
    private readonly workspaceService: RuntimeWorkspaceService,
    private readonly gitInstanceService: GitInstanceService,
    private readonly gitProviderFactory: GitProviderFactory,
  ) {}

  async validate(input: { gitInstanceId: number }): Promise<RuntimeEnvironmentValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      await this.validateGitInstalled();
    } catch (error) {
      errors.push(this.toMessage(error, "git is not installed or unavailable"));
    }

    try {
      await this.workspaceService.ensureRuntimeRootWritable();
    } catch (error) {
      errors.push(this.toMessage(error, "runtime workspace root is not writable"));
    }

    try {
      const freeBytes = await this.getFreeDiskBytes();
      if (freeBytes < 2 * 1024 * 1024 * 1024) {
        warnings.push(`low disk space warning: ${Math.floor(freeBytes / (1024 * 1024))} MB left`);
      }
    } catch (error) {
      warnings.push(this.toMessage(error, "failed to read disk free space"));
    }

    try {
      const instance = await this.gitInstanceService.getById(input.gitInstanceId);
      const provider = this.gitProviderFactory.create(instance);
      const connection = await provider.testConnection();
      if (!connection.ok) {
        errors.push(`gitlab reachability/token validation failed: ${connection.message}`);
      }
    } catch (error) {
      errors.push(this.toMessage(error, "gitlab reachability/token validation failed"));
    }

    return {
      valid: errors.length === 0,
      warnings,
      errors,
    };
  }

  private async validateGitInstalled(): Promise<void> {
    await execFileAsync("git", ["--version"]);
  }

  private async getFreeDiskBytes(): Promise<number> {
    const runtimeRoot = this.workspaceService.getRuntimeRoot();
    const stats = await statfs(path.dirname(runtimeRoot));
    return Number(stats.bavail) * Number(stats.bsize);
  }

  private toMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }

    return fallback;
  }
}
