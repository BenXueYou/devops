import { Injectable } from "@nestjs/common";
import { MemoryCacheService } from "../cache/memory-cache.service";
import { GitlabClient } from "../clients/gitlab.client";
import {
  GitBranchesResult,
  GitBranch,
  GitNamespacesResult,
  GitNamespace,
  GitProjectDetail,
  GitProject,
  GitProjectsResult,
  GitPipeline,
  GitProvider,
  GitTagsResult,
  GitTag,
} from "../interfaces/git-provider.interface";

@Injectable()
export class GitlabProvider {
  constructor(
    private readonly gitlabClient: GitlabClient,
    private readonly cache: MemoryCacheService,
  ) {}

  configure(config: { baseUrl: string; token: string; instanceId: number }) {
    return new GitlabProviderRuntime(this.gitlabClient, this.cache, config);
  }
}

class GitlabProviderRuntime implements GitProvider {
  constructor(
    private readonly gitlabClient: GitlabClient,
    private readonly cache: MemoryCacheService,
    private readonly config: { baseUrl: string; token: string; instanceId: number },
  ) {}

  async getProjects(input: {
    keyword?: string;
    namespaceId?: number;
    page: number;
    pageSize: number;
  }): Promise<GitProjectsResult> {
    const key = `gitlab:${this.config.instanceId}:projects:${input.namespaceId || "all"}:${input.keyword || ""}:${input.page}:${input.pageSize}`;
    const cached = this.cache.get<GitProjectsResult>(key);
    if (cached) {
      return cached;
    }

    const response = await this.gitlabClient.getProjects(
      { baseUrl: this.config.baseUrl, token: this.config.token },
      input,
    );

    const items: GitProject[] = response.items.map((item: any) => ({
      id: item.id,
      name: item.name,
      pathWithNamespace: item.path_with_namespace,
      defaultBranch: item.default_branch || "",
      webUrl: item.web_url,
      visibility: item.visibility,
      lastActivityAt: item.last_activity_at,
    }));

    const result: GitProjectsResult = {
      items,
      page: input.page,
      pageSize: input.pageSize,
      total: response.total,
    };

    this.cache.set(key, result, 20000);
    return result;
  }

  async getBranches(input: {
    projectId: number;
    keyword?: string;
    page: number;
    pageSize: number;
  }): Promise<GitBranchesResult> {
    const key = `gitlab:${this.config.instanceId}:branches:${input.projectId}:${input.keyword || ""}:${input.page}:${input.pageSize}`;
    const cached = this.cache.get<GitBranchesResult>(key);
    if (cached) {
      return cached;
    }

    const response = await this.gitlabClient.getBranches(
      { baseUrl: this.config.baseUrl, token: this.config.token },
      input,
    );

    const items: GitBranch[] = response.items.map((item: any) => ({
      name: item.name,
      merged: item.merged,
      protected: item.protected,
      default: item.default,
    }));

    const result = {
      items,
      page: input.page,
      pageSize: input.pageSize,
      total: response.total,
    };

    this.cache.set(key, result, 20000);
    return result;
  }

  async getTags(input: {
    projectId: number;
    keyword?: string;
    page: number;
    pageSize: number;
  }): Promise<GitTagsResult> {
    const key = `gitlab:${this.config.instanceId}:tags:${input.projectId}:${input.keyword || ""}:${input.page}:${input.pageSize}`;
    const cached = this.cache.get<GitTagsResult>(key);
    if (cached) {
      return cached;
    }

    const response = await this.gitlabClient.getTags(
      { baseUrl: this.config.baseUrl, token: this.config.token },
      input,
    );

    const items: GitTag[] = response.items.map((item: any) => ({
      name: item.name,
    }));

    const result = {
      items,
      page: input.page,
      pageSize: input.pageSize,
      total: response.total,
    };

    this.cache.set(key, result, 20000);
    return result;
  }

  async getNamespaces(input: { keyword?: string; page: number; pageSize: number }): Promise<GitNamespacesResult> {
    const key = `gitlab:${this.config.instanceId}:namespaces:${input.keyword || ""}:${input.page}:${input.pageSize}`;
    const cached = this.cache.get<GitNamespacesResult>(key);
    if (cached) {
      return cached;
    }

    const response = await this.gitlabClient.getNamespaces(
      { baseUrl: this.config.baseUrl, token: this.config.token },
      input,
    );

    const items: GitNamespace[] = response.items.map((item: any) => ({
      id: item.id,
      name: item.name,
      fullPath: item.full_path || item.path || item.name,
      parentId: item.parent_id ?? null,
    }));

    const result: GitNamespacesResult = {
      items,
      page: input.page,
      pageSize: input.pageSize,
      total: response.total,
    };

    this.cache.set(key, result, 20000);
    return result;
  }

  async getProjectById(projectId: number): Promise<GitProjectDetail> {
    const key = `gitlab:${this.config.instanceId}:project:${projectId}`;
    const cached = this.cache.get<GitProjectDetail>(key);
    if (cached) {
      return cached;
    }

    const project = (await this.gitlabClient.getProjectById(
      { baseUrl: this.config.baseUrl, token: this.config.token },
      projectId,
    )) as any;

    const result: GitProjectDetail = {
      id: project.id,
      name: project.name,
      defaultBranch: project.default_branch || "",
      httpCloneUrl: project.http_url_to_repo,
      webUrl: project.web_url,
    };

    this.cache.set(key, result, 20000);
    return result;
  }

  async ensureProject(input: {
    name: string;
    path?: string;
    visibility?: "private" | "internal" | "public";
    namespaceId?: number;
  }): Promise<GitProjectDetail> {
    const path = input.path?.trim();
    const name = input.name.trim();
    const namespacePart = input.namespaceId ? `:${input.namespaceId}` : ":self";
    const cacheKey = `gitlab:${this.config.instanceId}:ensure-project:${path || name}${namespacePart}`;
    const cached = this.cache.get<GitProjectDetail>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const created = await this.gitlabClient.createProject(
        { baseUrl: this.config.baseUrl, token: this.config.token },
        {
          name,
          path,
          visibility: input.visibility,
          namespaceId: input.namespaceId,
        },
      );

      const createdResult: GitProjectDetail = {
        id: created.id,
        name: created.name,
        defaultBranch: created.default_branch || "main",
        httpCloneUrl: created.http_url_to_repo,
        webUrl: created.web_url,
      };
      this.cache.set(cacheKey, createdResult, 20000);
      return createdResult;
    } catch (error) {
      const message = error instanceof Error ? error.message : "GitLab ensureProject failed";
      if (!message.includes("has already been taken")) {
        throw error;
      }

      const exists = await this.gitlabClient.findOwnedProjectByPath(
        { baseUrl: this.config.baseUrl, token: this.config.token },
        path || name,
        input.namespaceId,
      );

      if (!exists) {
        throw error;
      }

      const existResult: GitProjectDetail = {
        id: exists.id,
        name: exists.name,
        defaultBranch: exists.default_branch || "main",
        httpCloneUrl: exists.http_url_to_repo,
        webUrl: exists.web_url,
      };
      this.cache.set(cacheKey, existResult, 20000);
      return existResult;
    }
  }

  async triggerPipeline(input: {
    projectId: number;
    ref: string;
    variables?: Record<string, string>;
  }): Promise<GitPipeline> {
    const pipeline = await this.gitlabClient.triggerPipeline(
      { baseUrl: this.config.baseUrl, token: this.config.token },
      input,
    );

    return {
      id: pipeline.id,
      status: pipeline.status,
      ref: pipeline.ref,
      webUrl: pipeline.web_url,
      createdAt: pipeline.created_at,
      updatedAt: pipeline.updated_at,
      finishedAt: pipeline.finished_at,
    };
  }

  async getPipeline(input: { projectId: number; pipelineId: number }): Promise<GitPipeline> {
    const pipeline = await this.gitlabClient.getPipeline(
      { baseUrl: this.config.baseUrl, token: this.config.token },
      input,
    );

    return {
      id: pipeline.id,
      status: pipeline.status,
      ref: pipeline.ref,
      webUrl: pipeline.web_url,
      createdAt: pipeline.created_at,
      updatedAt: pipeline.updated_at,
      finishedAt: pipeline.finished_at,
    };
  }

  testConnection(): Promise<{ ok: boolean; message: string }> {
    return this.gitlabClient.testConnection({
      baseUrl: this.config.baseUrl,
      token: this.config.token,
    });
  }
}
