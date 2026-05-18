import { Injectable } from "@nestjs/common";
import { MemoryCacheService } from "../cache/memory-cache.service";
import { GitlabClient } from "../clients/gitlab.client";
import {
  GitBranchesResult,
  GitBranch,
  GitProject,
  GitProjectsResult,
  GitProvider,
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

  async getProjects(input: { keyword?: string; page: number; pageSize: number }): Promise<GitProjectsResult> {
    const key = `gitlab:${this.config.instanceId}:projects:${input.keyword || ""}:${input.page}:${input.pageSize}`;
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

  testConnection(): Promise<{ ok: boolean; message: string }> {
    return this.gitlabClient.testConnection({
      baseUrl: this.config.baseUrl,
      token: this.config.token,
    });
  }
}
