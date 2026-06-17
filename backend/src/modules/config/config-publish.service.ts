import { BadRequestException, HttpException, Injectable, InternalServerErrorException } from "@nestjs/common";
import { createHash } from "crypto";
import { existsSync } from "fs";
import { mkdir, readFile, writeFile } from "fs/promises";
import { dirname, isAbsolute, posix, resolve, join } from "path";
import simpleGit, { SimpleGit } from "simple-git";

type SftpClientCtor = new () => {
  connect(config: Record<string, unknown>): Promise<void>;
  end(): Promise<void>;
  exists(remotePath: string): Promise<false | "-" | "d" | "l">;
  get(remotePath: string): Promise<Buffer | string | NodeJS.ReadableStream>;
  mkdir(remotePath: string, recursive?: boolean): Promise<unknown>;
  put(input: Buffer | string, remotePath: string): Promise<unknown>;
};

// eslint-disable-next-line @typescript-eslint/no-var-requires
const SftpClient = require("ssh2-sftp-client") as SftpClientCtor;

export type PublishMode = "git" | "scp";

export interface GitPublishTarget {
  mode: "git";
  repoUrl: string;
  branch: string;
  filePath?: string;
  username?: string;
  password?: string;
}

export interface ScpPublishTarget {
  mode: "scp";
  host: string;
  port?: number;
  remoteDir: string;
  username: string;
  password: string;
}

export type ConfigPublishTarget = GitPublishTarget | ScpPublishTarget;

export interface ConfigPublishDefaults {
  mode?: PublishMode;
  repoUrl?: string;
  branch?: string;
  filePath?: string;
  username?: string;
  password?: string;
  host?: string;
  port?: number;
  remoteDir?: string;
}

export interface PublishFile {
  filePath: string;
  content: string | Buffer;
}

export interface PublishResult {
  mode: PublishMode;
  repoUrl?: string;
  branch?: string;
  host?: string;
  port?: number;
  remoteDir?: string;
  files: Array<{ filePath: string; changed: boolean }>;
  changed: boolean;
  commitHash?: string;
}

@Injectable()
export class ConfigPublishService {
  getDefaults(type?: string): ConfigPublishDefaults {
    const prefix = type?.toUpperCase() === "NGINX" ? "NGINX" : type?.toUpperCase() === "I18N" ? "I18N" : "CONFIG";
    return {
      mode: "git",
      repoUrl: process.env[`${prefix}_PUBLISH_REPO_URL`] ?? process.env.CONFIG_PUBLISH_REPO_URL ?? "",
      branch: process.env[`${prefix}_PUBLISH_BRANCH`] ?? process.env.CONFIG_PUBLISH_BRANCH ?? "",
      filePath:
        process.env[`${prefix}_PUBLISH_FILE_PATH`] ??
        (prefix === "I18N" ? process.env.I18N_PUBLISH_BASE_PATH : process.env.NGINX_PUBLISH_FILE_PATH) ??
        "",
      username: process.env[`${prefix}_PUBLISH_GIT_USERNAME`] ?? process.env.CONFIG_PUBLISH_GIT_USERNAME ?? "",
      password: process.env[`${prefix}_PUBLISH_GIT_PASSWORD`] ?? process.env.CONFIG_PUBLISH_GIT_PASSWORD ?? "",
      host: process.env[`${prefix}_PUBLISH_SCP_HOST`] ?? process.env.CONFIG_PUBLISH_SCP_HOST ?? "",
      port: Number(process.env[`${prefix}_PUBLISH_SCP_PORT`] ?? process.env.CONFIG_PUBLISH_SCP_PORT ?? 22),
      remoteDir: process.env[`${prefix}_PUBLISH_SCP_REMOTE_DIR`] ?? process.env.CONFIG_PUBLISH_SCP_REMOTE_DIR ?? "",
    };
  }

  resolveTarget(input: Partial<ConfigPublishTarget>, type?: string): ConfigPublishTarget {
    const defaults = this.getDefaults(type);
    const mode = (input.mode ?? defaults.mode ?? "git") as PublishMode;
    if (mode === "git") {
      const target: GitPublishTarget = {
        mode,
        repoUrl: String((input as Partial<GitPublishTarget>).repoUrl ?? defaults.repoUrl ?? "").trim(),
        branch: String((input as Partial<GitPublishTarget>).branch ?? defaults.branch ?? "").trim(),
        filePath: String((input as Partial<GitPublishTarget>).filePath ?? defaults.filePath ?? "").trim(),
        username: String((input as Partial<GitPublishTarget>).username ?? defaults.username ?? "").trim(),
        password: String((input as Partial<GitPublishTarget>).password ?? defaults.password ?? "").trim(),
      };
      if (!target.repoUrl) throw new BadRequestException("发布仓库地址不能为空");
      if (!target.branch) throw new BadRequestException("发布分支不能为空");
      if (target.filePath) target.filePath = this.normalizeFilePath(target.filePath);
      return target;
    }

    const target: ScpPublishTarget = {
      mode,
      host: String((input as Partial<ScpPublishTarget>).host ?? defaults.host ?? "").trim(),
      port: Number((input as Partial<ScpPublishTarget>).port ?? defaults.port ?? 22),
      remoteDir: this.normalizeRemoteDir(String((input as Partial<ScpPublishTarget>).remoteDir ?? defaults.remoteDir ?? "").trim()),
      username: String((input as Partial<ScpPublishTarget>).username ?? defaults.username ?? "").trim(),
      password: String((input as Partial<ScpPublishTarget>).password ?? defaults.password ?? "").trim(),
    };
    if (!target.host) throw new BadRequestException("SCP 远程主机不能为空");
    if (!target.username) throw new BadRequestException("SCP 用户名不能为空");
    if (!target.password) throw new BadRequestException("SCP 密码不能为空");
    if (!target.remoteDir) throw new BadRequestException("SCP 远程目录不能为空");
    return target;
  }

  async publishFiles(targetInput: Partial<ConfigPublishTarget>, files: PublishFile[], commitMessage: string, type?: string) {
    if (!files.length) {
      throw new BadRequestException("发布文件不能为空");
    }
    const target = this.resolveTarget(targetInput, type);
    const normalizedFiles = files.map((file) => ({
      filePath: this.normalizeFilePath(file.filePath),
      content: file.content,
    }));
    return target.mode === "git"
      ? this.publishToGit(target, normalizedFiles, commitMessage)
      : this.publishToScp(target, normalizedFiles);
  }

  private async publishToGit(target: GitPublishTarget, files: PublishFile[], commitMessage: string): Promise<PublishResult> {
    const authRepoUrl = this.withCredentials(target);
    const repoDir = this.getRepoDir(target.repoUrl);
    const git = simpleGit();
    let repoGit: SimpleGit | null = null;

    try {
      await mkdir(dirname(repoDir), { recursive: true });
      if (!existsSync(join(repoDir, ".git"))) {
        await git.clone(authRepoUrl, repoDir);
      }
      repoGit = simpleGit(repoDir);
      await repoGit.remote(["set-url", "origin", authRepoUrl]);
      await this.prepareBranch(repoGit, target.branch);
      await repoGit.addConfig("user.name", process.env.CONFIG_PUBLISH_GIT_USER_NAME ?? "DevOps Studio Bot");
      await repoGit.addConfig("user.email", process.env.CONFIG_PUBLISH_GIT_USER_EMAIL ?? "devops-studio-bot@local");

      const results: Array<{ filePath: string; changed: boolean }> = [];
      for (const file of files) {
        const outputPath = target.filePath && files.length === 1 ? target.filePath : file.filePath;
        const absoluteFilePath = this.resolveSafeRepoPath(repoDir, outputPath);
        const nextContent = Buffer.isBuffer(file.content) ? file.content : Buffer.from(this.withEndingNewline(file.content), "utf8");
        const previousContent = existsSync(absoluteFilePath) ? await readFile(absoluteFilePath) : null;
        const changed = !previousContent || !previousContent.equals(nextContent);
        results.push({ filePath: outputPath, changed });
        if (changed) {
          await mkdir(dirname(absoluteFilePath), { recursive: true });
          await writeFile(absoluteFilePath, nextContent);
          await repoGit.add(outputPath);
        }
      }

      const changed = results.some((item) => item.changed);
      if (!changed) {
        return { mode: "git", repoUrl: target.repoUrl, branch: target.branch, files: results, changed };
      }
      const commit = await repoGit.commit(commitMessage);
      await repoGit.push("origin", target.branch);
      return { mode: "git", repoUrl: target.repoUrl, branch: target.branch, files: results, changed, commitHash: commit.commit };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      const message = error instanceof Error ? error.message : String(error);
      throw new InternalServerErrorException(`配置发布仓库同步失败：${message}`);
    } finally {
      if (repoGit) {
        await repoGit.remote(["set-url", "origin", target.repoUrl]).catch(() => undefined);
      }
    }
  }

  private async publishToScp(target: ScpPublishTarget, files: PublishFile[]): Promise<PublishResult> {
    const client = new SftpClient();
    try {
      await client.connect({
        host: target.host,
        port: target.port ?? 22,
        username: target.username,
        password: target.password,
      });
      const results: Array<{ filePath: string; changed: boolean }> = [];
      for (const file of files) {
        const remotePath = posix.join(target.remoteDir, file.filePath);
        const remoteDir = posix.dirname(remotePath);
        const content = Buffer.isBuffer(file.content) ? file.content : Buffer.from(this.withEndingNewline(file.content), "utf8");
        await client.mkdir(remoteDir, true);
        const exists = await client.exists(remotePath);
        let changed = true;
        if (exists === "-") {
          const previous = await client.get(remotePath);
          const previousBuffer = Buffer.isBuffer(previous) ? previous : Buffer.from(String(previous));
          changed = !previousBuffer.equals(content);
        }
        if (changed) {
          await client.put(content, remotePath);
        }
        results.push({ filePath: file.filePath, changed });
      }
      return {
        mode: "scp",
        host: target.host,
        port: target.port ?? 22,
        remoteDir: target.remoteDir,
        files: results,
        changed: results.some((item) => item.changed),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new InternalServerErrorException(`SCP 发布失败：${message}`);
    } finally {
      await client.end().catch(() => undefined);
    }
  }

  private async prepareBranch(git: SimpleGit, branch: string): Promise<void> {
    await git.fetch("origin", branch);
    const branches = await git.branch(["-a"]);
    const remoteBranch = `remotes/origin/${branch}`;
    if (!branches.all.includes(remoteBranch) && !branches.all.includes(branch)) {
      throw new BadRequestException("发布分支不存在");
    }
    await git.checkout(["-B", branch, `origin/${branch}`]);
    await git.pull("origin", branch);
  }

  private getRepoDir(repoUrl: string): string {
    const hash = createHash("sha1").update(repoUrl).digest("hex");
    const baseDir = process.env.CONFIG_PUBLISH_WORKDIR ?? "workspace/config-publish";
    return resolve(baseDir, hash);
  }

  private withCredentials(target: GitPublishTarget): string {
    if (!target.username && !target.password) return target.repoUrl;
    let url: URL;
    try {
      url = new URL(target.repoUrl);
    } catch {
      throw new BadRequestException("发布仓库地址格式无效");
    }
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new BadRequestException("带账号密码发布仅支持 HTTP/HTTPS 仓库地址");
    }
    url.username = target.username ?? "";
    url.password = target.password ?? "";
    return url.toString();
  }

  private normalizeFilePath(filePath: string): string {
    const normalized = filePath.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!normalized || normalized.split("/").includes("..") || isAbsolute(filePath) || /[\u0000-\u001f]/.test(normalized)) {
      throw new BadRequestException("发布文件路径必须是安全的相对路径");
    }
    return normalized;
  }

  private normalizeRemoteDir(remoteDir: string): string {
    const normalized = remoteDir.replace(/\\/g, "/").replace(/\/+$/, "");
    if (!normalized || !normalized.startsWith("/") || normalized.includes("..") || /[\u0000-\u001f]/.test(normalized)) {
      throw new BadRequestException("SCP 远程目录必须是安全的绝对目录");
    }
    const allowedPrefix = process.env.CONFIG_PUBLISH_SCP_ALLOWED_PREFIX;
    if (allowedPrefix && !normalized.startsWith(allowedPrefix.replace(/\/+$/, ""))) {
      throw new BadRequestException("SCP 远程目录不在允许的目录范围内");
    }
    return normalized;
  }

  private resolveSafeRepoPath(repoDir: string, filePath: string): string {
    const repoRoot = resolve(repoDir);
    const targetPath = resolve(repoRoot, filePath);
    if (targetPath !== repoRoot && !targetPath.startsWith(`${repoRoot}\\`) && !targetPath.startsWith(`${repoRoot}/`)) {
      throw new BadRequestException("发布文件路径必须位于仓库目录内");
    }
    return targetPath;
  }

  private withEndingNewline(content: string): string {
    return content.endsWith("\n") ? content : `${content}\n`;
  }
}
