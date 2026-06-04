import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { spawn, spawnSync } from "child_process";
import { access, cp, mkdir, readdir, rm } from "fs/promises";
import * as path from "path";
import simpleGit from "simple-git";
import { constants as fsConstants } from "fs";
import { RUNTIME_TASK_EVENT_REPOSITORY, RuntimeTaskEventRepository } from "../repositories/runtime-task-event.repository";
import { RUNTIME_TASK_LOG_REPOSITORY, RuntimeTaskLogRepository } from "../repositories/runtime-task-log.repository";
import { RuntimeWorkspaceService } from "../environment/runtime-workspace.service";
import { RuntimeTaskProgress } from "../state-machine/runtime-task-progress.enum";
import { RuntimeWorkspaceLifecycleStatus } from "../state-machine/runtime-workspace-lifecycle-status.enum";
import { RuntimeWorkspace } from "../types/runtime-workspace.type";
import { RuntimeWorkspaceRepository, RUNTIME_WORKSPACE_REPOSITORY } from "./runtime-workspace.repository";
import { GitProviderFactory } from "../../git/services/git-provider.factory";
import { GitInstanceService } from "../../git/services/git-instance.service";

@Injectable()
export class RuntimeWorkspaceMetadataService {
  private readonly exportsRoot = path.resolve("exports/runtime");
  private readonly toolRoot = path.resolve("tool");

  constructor(
    @Inject(RUNTIME_WORKSPACE_REPOSITORY)
    private readonly repository: RuntimeWorkspaceRepository,
    private readonly runtimeWorkspaceService: RuntimeWorkspaceService,
    private readonly gitInstanceService: GitInstanceService,
    private readonly gitProviderFactory: GitProviderFactory,
    @Inject(RUNTIME_TASK_EVENT_REPOSITORY)
    private readonly eventRepository: RuntimeTaskEventRepository,
    @Inject(RUNTIME_TASK_LOG_REPOSITORY)
    private readonly logRepository: RuntimeTaskLogRepository,
  ) {}

  async createFromTask(input: {
    taskId: number;
    workspaceName: string;
    rootDir: string;
    gitInstanceId: number;
    currentBranch?: string | null;
  }): Promise<RuntimeWorkspace> {
    const exists = await this.repository.findByTaskId(input.taskId);
    if (exists) {
      return exists;
    }

    return this.repository.create({
      taskId: input.taskId,
      workspaceName: input.workspaceName,
      rootDir: input.rootDir,
      gitInstanceId: input.gitInstanceId,
      status: RuntimeWorkspaceLifecycleStatus.Active,
      currentBranch: input.currentBranch ?? null,
      lastUsedAt: new Date(),
    });
  }

  async list(): Promise<RuntimeWorkspace[]> {
    const list = await this.repository.findAll();
    return Promise.all(list.map((item) => this.decorateArchiveState(item)));
  }

  async getById(id: number): Promise<RuntimeWorkspace> {
    const workspace = await this.repository.findById(id);
    if (!workspace) {
      throw new NotFoundException(`Runtime workspace ${id} not found`);
    }

    return this.decorateArchiveState(workspace);
  }

  async reopen(id: number): Promise<RuntimeWorkspace> {
    const workspace = await this.repository.touchLastUsed(id);
    if (!workspace) {
      throw new NotFoundException(`Runtime workspace ${id} not found`);
    }

    await this.eventRepository.create({
      taskId: workspace.taskId,
      eventType: "WORKSPACE_REOPENED",
      progress: RuntimeTaskProgress.Completed,
      message: "workspace reopened",
      payloadJson: { workspaceId: workspace.id, rootDir: workspace.rootDir },
    });
    await this.logRepository.create({
      taskId: workspace.taskId,
      level: "INFO",
      progress: RuntimeTaskProgress.Completed,
      message: "workspace reopened",
    });

    return workspace;
  }

  async archive(id: number): Promise<RuntimeWorkspace> {
    const workspace = await this.getById(id);
    this.runtimeWorkspaceService.validateTaskRootPath(workspace.taskId, workspace.rootDir);
    await access(workspace.rootDir, fsConstants.R_OK);

    await this.buildArchivePackage(workspace);

    const archived = await this.repository.updateStatus(id, RuntimeWorkspaceLifecycleStatus.Archived);
    if (!archived) {
      throw new NotFoundException(`Runtime workspace ${id} not found`);
    }

    await this.eventRepository.create({
      taskId: archived.taskId,
      eventType: "WORKSPACE_PACKAGE_CREATED",
      progress: RuntimeTaskProgress.Completed,
      message: "workspace archive created",
      payloadJson: { workspaceId: archived.id },
    });

    await this.logRepository.create({
      taskId: archived.taskId,
      level: "INFO",
      message: "workspace archived to zip package",
    });

    return this.decorateArchiveState(archived);
  }

  async setFavorite(id: number, favorite: boolean): Promise<RuntimeWorkspace> {
    const workspace = await this.repository.updateFavorite(id, favorite);
    if (!workspace) {
      throw new NotFoundException(`Runtime workspace ${id} not found`);
    }

    return workspace;
  }

  async openInVSCode(id: number): Promise<RuntimeWorkspace> {
    const workspace = await this.getById(id);
    this.runtimeWorkspaceService.validateTaskRootPath(workspace.taskId, workspace.rootDir);

    if (process.platform === "win32") {
      this.spawnDetached("cmd", ["/c", "code", "."], workspace.rootDir);
    } else if (process.platform === "darwin") {
      this.spawnDetached("open", ["-a", "Visual Studio Code", workspace.rootDir], workspace.rootDir);
    } else {
      this.spawnDetached("code", ["."], workspace.rootDir);
    }

    await this.eventRepository.create({
      taskId: workspace.taskId,
      eventType: "WORKSPACE_OPENED",
      progress: RuntimeTaskProgress.Completed,
      message: "workspace opened",
      payloadJson: { workspaceId: workspace.id, rootDir: workspace.rootDir },
    });
    await this.logRepository.create({
      taskId: workspace.taskId,
      level: "INFO",
      progress: RuntimeTaskProgress.Completed,
      message: "workspace opened in vscode",
    });

    return (await this.repository.touchLastUsed(id)) || workspace;
  }

  async openTerminal(id: number): Promise<RuntimeWorkspace> {
    const workspace = await this.getById(id);
    this.runtimeWorkspaceService.validateTaskRootPath(workspace.taskId, workspace.rootDir);

    if (process.platform === "win32") {
      this.spawnDetached("powershell.exe", ["-NoExit"], workspace.rootDir);
    } else if (process.platform === "darwin") {
      this.spawnDetached("open", ["-a", "Terminal", workspace.rootDir], workspace.rootDir);
    } else {
      if (this.commandExists("gnome-terminal")) {
        this.spawnDetached("gnome-terminal", ["--working-directory", workspace.rootDir], workspace.rootDir);
      } else {
        this.spawnDetached("x-terminal-emulator", ["--working-directory", workspace.rootDir], workspace.rootDir);
      }
    }

    await this.eventRepository.create({
      taskId: workspace.taskId,
      eventType: "TERMINAL_OPENED",
      progress: RuntimeTaskProgress.Completed,
      message: "workspace terminal opened",
      payloadJson: { workspaceId: workspace.id, rootDir: workspace.rootDir },
    });
    await this.logRepository.create({
      taskId: workspace.taskId,
      level: "INFO",
      progress: RuntimeTaskProgress.Completed,
      message: "workspace terminal opened",
    });

    return (await this.repository.touchLastUsed(id)) || workspace;
  }

  async markCleanedByTask(taskId: number): Promise<void> {
    const workspace = await this.repository.findByTaskId(taskId);
    if (!workspace) {
      return;
    }

    await this.repository.updateStatus(workspace.id, RuntimeWorkspaceLifecycleStatus.Cleaned);
  }

  /**
   * 同步工作区的方法
   * @param id - 工作区ID
   * @returns 返回同步后的RuntimeWorkspace对象
   */
  async sync(id: number): Promise<RuntimeWorkspace> {
    // 根据ID获取工作区信息
    const workspace = await this.getById(id);

    // 创建同步开始事件记录
    await this.eventRepository.create({
      taskId: workspace.taskId,
      eventType: "WORKSPACE_SYNC_STARTED",
      progress: RuntimeTaskProgress.Completed,
      message: "workspace sync started",
      payloadJson: { workspaceId: workspace.id },
    });

    try {
      // 初始化git实例
      const git = simpleGit(workspace.rootDir);
      // 记录git fetch操作日志
      await this.logRepository.create({
        taskId: workspace.taskId,
        level: "INFO",
        message: "git fetch",
      });
      await git.fetch();

      // 获取本地分支信息并确定当前分支
      const branchSummary = await git.branchLocal();
      const currentBranch = branchSummary.current || workspace.currentBranch || "master";

      // 记录git checkout操作日志并执行切换分支
      await this.logRepository.create({
        taskId: workspace.taskId,
        level: "INFO",
        message: `git checkout ${currentBranch}`,
      });
      await git.checkout(currentBranch);

      // 记录git pull操作日志并执行拉取最新代码
      await this.logRepository.create({
        taskId: workspace.taskId,
        level: "INFO",
        message: "git pull",
      });
      await git.pull("origin", currentBranch);

      // Remove nested child repository metadata to keep workspace distributable and pushable as a single repo.
      await this.removeNestedGitDirs(workspace.rootDir);

      // 更新同步结果并检查是否成功
      const synced = await this.repository.updateSyncResult(workspace.id, currentBranch, new Date());
      if (!synced) {
        throw new NotFoundException(`Runtime workspace ${id} not found`);
      }

      // 创建同步完成事件记录
      await this.eventRepository.create({
        taskId: workspace.taskId,
        eventType: "WORKSPACE_SYNC_COMPLETED",
        progress: RuntimeTaskProgress.Completed,
        message: "workspace sync completed",
        payloadJson: { workspaceId: workspace.id, branch: currentBranch },
      });

      return this.decorateArchiveState(synced);
    } catch (error) {
      // 处理同步过程中的错误
      const message = error instanceof Error ? error.message : "workspace sync failed";
      // 创建同步失败事件记录
      await this.eventRepository.create({
        taskId: workspace.taskId,
        eventType: "WORKSPACE_SYNC_FAILED",
        progress: RuntimeTaskProgress.Failed,
        message: "workspace sync failed",
        payloadJson: { workspaceId: workspace.id, reason: message },
      });
      // 记录错误日志
      await this.logRepository.create({
        taskId: workspace.taskId,
        level: "ERROR",
        progress: RuntimeTaskProgress.Failed,
        message: `sync failed: ${message}`,
      });
      // 抛出错误以便上层处理
      throw error;
    }
  }

  async pushWorkspaceToRemote(input: {
    workspaceId: number;
    projectName?: string;
    projectPath?: string;
    branch?: string;
    namespaceId?: number;
  }): Promise<{ workspaceId: number; projectId: number; projectWebUrl?: string; remoteUrl: string; branch: string }> {
    const workspace = await this.getById(input.workspaceId);
    this.runtimeWorkspaceService.validateTaskRootPath(workspace.taskId, workspace.rootDir);

    const gitInstance = await this.gitInstanceService.getById(workspace.gitInstanceId);
    const provider = this.gitProviderFactory.create(gitInstance);

    const projectPath = this.normalizeProjectPath(input.projectPath || workspace.workspaceName, workspace.id);
    const ensuredProject = await provider.ensureProject({
      name: input.projectName?.trim() || workspace.workspaceName,
      path: projectPath,
      visibility: "private",
      namespaceId: input.namespaceId,
    });

    const remoteUrlWithToken = this.injectGitlabTokenToHttpUrl(ensuredProject.httpCloneUrl, gitInstance.token);
    const remoteName = "runtime-origin";
    const branch = (input.branch || workspace.currentBranch || "main").trim() || "main";

    await this.removeNestedGitDirs(workspace.rootDir);

    const git = simpleGit(workspace.rootDir);
    const isRepo = await this.hasOwnGitRepository(workspace.rootDir);

    if (!isRepo) {
      const entries = await readdir(workspace.rootDir);
      if (entries.length === 0) {
        throw new BadRequestException("workspace has no files to push");
      }
      await git.init();
      await git.addConfig("user.name", "DevOps Studio Bot");
      await git.addConfig("user.email", "devops-studio-bot@local");
      await git.add(".");
      await git.commit("chore: initialize workspace snapshot");
    } else {
      const hasCommits = await this.hasGitCommits(git);
      const status = await git.status();
      if (!hasCommits && status.files.length === 0) {
        throw new BadRequestException("workspace has no files to push");
      }

      if (!hasCommits) {
        await git.addConfig("user.name", "DevOps Studio Bot");
        await git.addConfig("user.email", "devops-studio-bot@local");
        await git.add(".");
        await git.commit("chore: initialize workspace snapshot");
      } else if (status.files.length > 0) {
        await git.add(".");
        await git.commit("chore: update workspace snapshot");
      }
    }

    const postStatus = await git.status();
    if (postStatus.files.length > 0) {
      await git.add(".");
      await git.commit("chore: update workspace snapshot");
    }

    const remotes = await git.getRemotes(true);
    const existingRemote = remotes.find((item) => item.name === remoteName);
    if (existingRemote) {
      await git.removeRemote(remoteName);
    }
    await git.addRemote(remoteName, remoteUrlWithToken);

    await this.logRepository.create({
      taskId: workspace.taskId,
      level: "INFO",
      message: `git push ${remoteName} HEAD:${branch}`,
    });
    await git.push(["-u", remoteName, `HEAD:${branch}`]);

    await this.eventRepository.create({
      taskId: workspace.taskId,
      eventType: "WORKSPACE_PUSH_COMPLETED",
      progress: RuntimeTaskProgress.Completed,
      message: "workspace push completed",
      payloadJson: {
        workspaceId: workspace.id,
        projectId: ensuredProject.id,
        branch,
      },
    });

    const refreshed = await this.repository.updateSyncResult(workspace.id, branch, new Date());
    if (!refreshed) {
      throw new NotFoundException(`Runtime workspace ${workspace.id} not found`);
    }

    return {
      workspaceId: workspace.id,
      projectId: ensuredProject.id,
      projectWebUrl: ensuredProject.webUrl,
      remoteUrl: ensuredProject.httpCloneUrl,
      branch,
    };
  }

  async getArchivedWorkspacePackage(workspaceId: number): Promise<{ zipPath: string; fileName: string; workspaceName: string }> {
    const workspace = await this.getById(workspaceId);
    const zipPath = this.getArchiveZipPath(workspace.id, workspace.workspaceName);
    try {
      await access(zipPath, fsConstants.R_OK);
    } catch {
      throw new BadRequestException("workspace is not archived yet, archive first before downloading");
    }

    return {
      zipPath,
      fileName: `${workspace.workspaceName}-${workspace.id}.zip`,
      workspaceName: workspace.workspaceName,
    };
  }

  private spawnDetached(command: string, args: string[], cwd: string): void {
    const child = spawn(command, args, {
      cwd,
      detached: true,
      stdio: "ignore",
      windowsHide: false,
    });
    child.unref();
  }

  private commandExists(command: string): boolean {
    const result = spawnSync("which", [command]);
    return result.status === 0;
  }

  private async hasGitCommits(git: ReturnType<typeof simpleGit>): Promise<boolean> {
    try {
      await git.raw(["rev-parse", "--verify", "HEAD"]);
      return true;
    } catch {
      return false;
    }
  }

  private async hasOwnGitRepository(workspaceRoot: string): Promise<boolean> {
    try {
      await access(path.join(workspaceRoot, ".git"), fsConstants.F_OK);
      return true;
    } catch {
      return false;
    }
  }

  private async decorateArchiveState(workspace: RuntimeWorkspace): Promise<RuntimeWorkspace> {
    const zipPath = this.getArchiveZipPath(workspace.id, workspace.workspaceName);
    let isArchived = false;
    try {
      await access(zipPath, fsConstants.R_OK);
      isArchived = true;
    } catch {
      isArchived = false;
    }

    return {
      ...workspace,
      isArchived,
      archivedFileName: isArchived ? path.basename(zipPath) : null,
    };
  }

  private async buildArchivePackage(workspace: RuntimeWorkspace): Promise<void> {
    await mkdir(this.exportsRoot, { recursive: true });
    const packageName = `${this.normalizeProjectPath(workspace.workspaceName, workspace.id)}-${workspace.id}`;
    const stagingDir = path.join(this.exportsRoot, packageName);
    const zipPath = this.getArchiveZipPath(workspace.id, workspace.workspaceName);

    await rm(stagingDir, { recursive: true, force: true });
    await rm(zipPath, { force: true });
    await mkdir(stagingDir, { recursive: true });

    await cp(workspace.rootDir, path.join(stagingDir, "workspace"), {
      recursive: true,
      filter: (source) => !source.endsWith(`${path.sep}.git`) && !source.includes(`${path.sep}.git${path.sep}`),
    });

    try {
      await access(this.toolRoot, fsConstants.R_OK);
      await cp(this.toolRoot, path.join(stagingDir, "tool"), { recursive: true });
    } catch {
      // tool directory is optional for older deployments.
    }

    await this.compressDirectory(stagingDir, zipPath);
    await rm(stagingDir, { recursive: true, force: true });
  }

  private getArchiveZipPath(workspaceId: number, workspaceName: string): string {
    const slug = this.normalizeProjectPath(workspaceName, workspaceId);
    return path.join(this.exportsRoot, `${slug}-${workspaceId}.zip`);
  }

  private async removeNestedGitDirs(workspaceRoot: string): Promise<void> {
    const removeRecursively = async (currentDir: string): Promise<void> => {
      const entries = await readdir(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) {
          continue;
        }

        const fullPath = path.join(currentDir, entry.name);
        if (entry.name === ".git") {
          if (path.resolve(fullPath) !== path.resolve(path.join(workspaceRoot, ".git"))) {
            await rm(fullPath, { recursive: true, force: true });
          }
          continue;
        }

        await removeRecursively(fullPath);
      }
    };

    await removeRecursively(workspaceRoot);
  }

  private injectGitlabTokenToHttpUrl(httpUrl: string, token: string): string {
    const parsed = new URL(httpUrl);
    parsed.username = "oauth2";
    parsed.password = token;
    return parsed.toString();
  }

  private normalizeProjectPath(rawName: string, workspaceId: number): string {
    const normalized = rawName
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60);

    if (normalized) {
      return normalized;
    }

    return `workspace-${workspaceId}`;
  }

  private compressDirectory(sourceDir: string, zipPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const targetDir = path.dirname(zipPath);

      if (process.platform === "win32") {
        const escapedSource = this.escapePowerShellString(path.join(sourceDir, "*"));
        const escapedZip = this.escapePowerShellString(zipPath);
        const command = `Compress-Archive -Path ${escapedSource} -DestinationPath ${escapedZip} -Force`;
        const child = spawn("powershell.exe", ["-NoProfile", "-Command", command], { cwd: targetDir });

        child.on("error", reject);
        child.on("exit", (code) => {
          if (code === 0) {
            resolve();
            return;
          }
          reject(new Error(`Compress-Archive failed with exit code ${code ?? "unknown"}`));
        });
        return;
      }

      const child = spawn("zip", ["-r", "-q", zipPath, "."], { cwd: sourceDir });
      child.on("error", reject);
      child.on("exit", (code) => {
        if (code === 0) {
          resolve();
          return;
        }
        reject(new Error(`zip failed with exit code ${code ?? "unknown"}`));
      });
    });
  }

  private escapePowerShellString(value: string): string {
    return `'${value.replace(/'/g, "''")}'`;
  }
}
