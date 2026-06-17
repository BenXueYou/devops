import { BadRequestException, HttpException, Injectable, InternalServerErrorException } from "@nestjs/common";
import { createHash } from "crypto";
import { existsSync } from "fs";
import { mkdir, readFile, writeFile } from "fs/promises";
import { dirname, isAbsolute, join, resolve } from "path";
import simpleGit, { SimpleGit } from "simple-git";

export interface MenuPublishTarget {
  repoUrl: string;
  branch: string;
  filePath: string;
  username?: string;
  password?: string;
}

export interface MenuPublishResult {
  repoUrl: string;
  branch: string;
  filePath: string;
  username?: string;
  changed: boolean;
  commitHash?: string;
}

@Injectable()
export class MenuPublishService {
  getDefaults(): MenuPublishTarget {
    return {
      repoUrl: process.env.MENU_PUBLISH_REPO_URL ?? "http://192.168.1.100:8090/basic/frontend/static-resource.git",
      branch: process.env.MENU_PUBLISH_BRANCH ?? "",
      filePath: process.env.MENU_PUBLISH_FILE_PATH ?? "src/menu-data.json",
      username: process.env.MENU_PUBLISH_GIT_USERNAME ?? "",
      password: process.env.MENU_PUBLISH_GIT_PASSWORD ?? "",
    };
  }

  resolveTarget(input: Partial<MenuPublishTarget> = {}): MenuPublishTarget {
    const defaults = this.getDefaults();
    const target = {
      repoUrl: String(input.repoUrl ?? defaults.repoUrl).trim(),
      branch: String(input.branch ?? defaults.branch).trim(),
      filePath: this.normalizeFilePath(String(input.filePath ?? defaults.filePath).trim()),
      username: String(input.username ?? defaults.username ?? "").trim(),
      password: String(input.password ?? defaults.password ?? "").trim(),
    };

    if (!target.repoUrl) {
      throw new BadRequestException("菜单发布仓库地址不能为空");
    }
    if (!target.branch) {
      throw new BadRequestException("菜单发布分支不能为空");
    }
    if (!target.filePath) {
      throw new BadRequestException("菜单发布文件路径不能为空");
    }
    return target;
  }

  async publish(target: MenuPublishTarget, jsonText: string, commitMessage: string): Promise<MenuPublishResult> {
    const normalizedTarget = this.resolveTarget(target);
    const authRepoUrl = this.withCredentials(normalizedTarget);
    const repoDir = this.getRepoDir(normalizedTarget.repoUrl);
    const git = simpleGit();
    let repoGit: SimpleGit | null = null;

    try {
      await mkdir(dirname(repoDir), { recursive: true });
      if (!existsSync(join(repoDir, ".git"))) {
        await git.clone(authRepoUrl, repoDir);
      }

      repoGit = simpleGit(repoDir);
      await repoGit.remote(["set-url", "origin", authRepoUrl]);
      await this.prepareBranch(repoGit, normalizedTarget.branch);
      await repoGit.addConfig("user.name", process.env.MENU_PUBLISH_GIT_USER_NAME ?? "DevOps Studio Bot");
      await repoGit.addConfig("user.email", process.env.MENU_PUBLISH_GIT_USER_EMAIL ?? "devops-studio-bot@local");

      const absoluteFilePath = this.resolveSafeRepoPath(repoDir, normalizedTarget.filePath);
      const nextContent = jsonText.endsWith("\n") ? jsonText : `${jsonText}\n`;
      const previousContent = existsSync(absoluteFilePath) ? await readFile(absoluteFilePath, "utf8") : null;
      if (previousContent === nextContent) {
        return this.toResult(normalizedTarget, false);
      }

      await mkdir(dirname(absoluteFilePath), { recursive: true });
      await writeFile(absoluteFilePath, nextContent, "utf8");
      await repoGit.add(normalizedTarget.filePath);
      const commit = await repoGit.commit(commitMessage);
      await repoGit.push("origin", normalizedTarget.branch);
      return this.toResult(normalizedTarget, true, commit.commit);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new InternalServerErrorException(`菜单发布仓库同步失败：${message}`);
    } finally {
      if (repoGit) {
        await repoGit.remote(["set-url", "origin", normalizedTarget.repoUrl]).catch(() => undefined);
      }
    }
  }

  private async prepareBranch(git: SimpleGit, branch: string): Promise<void> {
    await git.fetch("origin", branch);
    const branches = await git.branch(["-a"]);
    const remoteBranch = `remotes/origin/${branch}`;
    if (!branches.all.includes(remoteBranch) && !branches.all.includes(branch)) {
      throw new BadRequestException("菜单发布分支不存在");
    }
    await git.checkout(["-B", branch, `origin/${branch}`]);
    await git.pull("origin", branch);
  }

  private getRepoDir(repoUrl: string): string {
    const hash = createHash("sha1").update(repoUrl).digest("hex");
    const baseDir = process.env.MENU_PUBLISH_WORKDIR ?? "workspace/menu-publish";
    return resolve(baseDir, hash);
  }

  private withCredentials(target: MenuPublishTarget): string {
    if (!target.username && !target.password) {
      return target.repoUrl;
    }
    let url: URL;
    try {
      url = new URL(target.repoUrl);
    } catch {
      throw new BadRequestException("菜单发布仓库地址格式无效");
    }
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new BadRequestException("带账号密码发布仅支持 HTTP/HTTPS 仓库地址");
    }
    url.username = target.username ?? "";
    url.password = target.password ?? "";
    return url.toString();
  }

  private toResult(target: MenuPublishTarget, changed: boolean, commitHash?: string): MenuPublishResult {
    return {
      repoUrl: target.repoUrl,
      branch: target.branch,
      filePath: target.filePath,
      username: target.username || undefined,
      changed,
      commitHash,
    };
  }

  private normalizeFilePath(filePath: string): string {
    const normalized = filePath.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!normalized || normalized.split("/").includes("..") || isAbsolute(filePath)) {
      throw new BadRequestException("菜单发布文件路径必须是安全的相对路径");
    }
    return normalized;
  }

  private resolveSafeRepoPath(repoDir: string, filePath: string): string {
    const repoRoot = resolve(repoDir);
    const targetPath = resolve(repoRoot, filePath);
    if (targetPath !== repoRoot && !targetPath.startsWith(`${repoRoot}\\`) && !targetPath.startsWith(`${repoRoot}/`)) {
      throw new BadRequestException("菜单发布文件路径必须位于仓库目录内");
    }
    return targetPath;
  }
}
