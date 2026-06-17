import { Injectable } from "@nestjs/common";

interface ClientConfig {
  baseUrl: string;
  token: string;
}

interface GitlabProjectPayload {
  id: number;
  name: string;
  path: string;
  path_with_namespace: string;
  default_branch?: string;
  http_url_to_repo: string;
  web_url: string;
}

interface GitlabPipelinePayload {
  id: number;
  status: string;
  ref: string;
  web_url?: string;
  created_at?: string;
  updated_at?: string;
  finished_at?: string | null;
}

@Injectable()
export class GitlabClient {
  async getProjects(
    config: ClientConfig,
    input: { keyword?: string; namespaceId?: number; page: number; pageSize: number },
  ): Promise<{ items: unknown[]; total: number }> {
    const query = new URLSearchParams();
    query.set("simple", "true");
    query.set("page", String(input.page));
    query.set("per_page", String(Math.min(input.pageSize, 100)));
    if (input.keyword) {
      query.set("search", input.keyword);
    }

    const endpoint = input.namespaceId
      ? `${config.baseUrl}/api/v4/groups/${input.namespaceId}/projects?${query.toString()}`
      : `${config.baseUrl}/api/v4/projects?${query.toString()}`;

    const response = await fetch(endpoint, {
      headers: this.buildHeaders(config.token),
    });

    if (!response.ok) {
      throw new Error(`GitLab getProjects failed: ${response.status}`);
    }

    const items = (await response.json()) as unknown[];
    const totalHeader = response.headers.get("x-total");
    const total = totalHeader ? Number(totalHeader) : items.length;

    return { items, total };
  }

  async getBranches(
    config: ClientConfig,
    input: { projectId: number; keyword?: string; page: number; pageSize: number },
  ): Promise<{ items: unknown[]; total: number }> {
    const query = new URLSearchParams();
    query.set("page", String(input.page));
    query.set("per_page", String(Math.min(input.pageSize, 100)));
    if (input.keyword) {
      query.set("search", input.keyword);
    }

    const response = await fetch(
      `${config.baseUrl}/api/v4/projects/${input.projectId}/repository/branches?${query.toString()}`,
      {
        headers: this.buildHeaders(config.token),
      },
    );

    if (!response.ok) {
      throw new Error(`GitLab getBranches failed: ${response.status}`);
    }

    const items = (await response.json()) as unknown[];
    const totalHeader = response.headers.get("x-total");
    const total = totalHeader ? Number(totalHeader) : items.length;

    return { items, total };
  }

  async getTags(
    config: ClientConfig,
    input: { projectId: number; keyword?: string; page: number; pageSize: number },
  ): Promise<{ items: unknown[]; total: number }> {
    const query = new URLSearchParams();
    query.set("page", String(input.page));
    query.set("per_page", String(input.pageSize));
    if (input.keyword) {
      query.set("search", input.keyword);
    }

    const response = await fetch(
      `${config.baseUrl}/api/v4/projects/${input.projectId}/repository/tags?${query.toString()}`,
      {
        headers: this.buildHeaders(config.token),
      },
    );

    if (!response.ok) {
      throw new Error(`GitLab getTags failed: ${response.status}`);
    }

    const items = (await response.json()) as unknown[];
    const totalHeader = response.headers.get("x-total");
    const total = totalHeader ? Number(totalHeader) : items.length;

    return { items, total };
  }

  async getProjectById(config: ClientConfig, projectId: number): Promise<unknown> {
    const response = await fetch(`${config.baseUrl}/api/v4/projects/${projectId}`, {
      headers: this.buildHeaders(config.token),
    });

    if (!response.ok) {
      throw new Error(`GitLab getProjectById failed: ${response.status}`);
    }

    return response.json();
  }

  async triggerPipeline(
    config: ClientConfig,
    input: { projectId: number; ref: string; variables?: Record<string, string> },
  ): Promise<GitlabPipelinePayload> {
    const variables = Object.entries(input.variables ?? {}).map(([key, value]) => ({ key, value }));
    const response = await fetch(`${config.baseUrl}/api/v4/projects/${input.projectId}/pipeline`, {
      method: "POST",
      headers: this.buildHeaders(config.token),
      body: JSON.stringify({
        ref: input.ref,
        variables,
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`GitLab triggerPipeline failed: ${response.status} ${detail}`);
    }

    return response.json() as Promise<GitlabPipelinePayload>;
  }

  async getPipeline(
    config: ClientConfig,
    input: { projectId: number; pipelineId: number },
  ): Promise<GitlabPipelinePayload> {
    const response = await fetch(`${config.baseUrl}/api/v4/projects/${input.projectId}/pipelines/${input.pipelineId}`, {
      headers: this.buildHeaders(config.token),
    });

    if (!response.ok) {
      throw new Error(`GitLab getPipeline failed: ${response.status}`);
    }

    return response.json() as Promise<GitlabPipelinePayload>;
  }

  async createProject(
    config: ClientConfig,
    input: { name: string; path?: string; visibility?: "private" | "internal" | "public"; namespaceId?: number },
  ): Promise<GitlabProjectPayload> {
    const body: Record<string, unknown> = {
      name: input.name,
      visibility: input.visibility || "private",
      initialize_with_readme: false,
    };

    if (input.path?.trim()) {
      body.path = input.path.trim();
    }

    if (typeof input.namespaceId === "number" && Number.isInteger(input.namespaceId) && input.namespaceId > 0) {
      body.namespace_id = input.namespaceId;
    }

    const response = await fetch(`${config.baseUrl}/api/v4/projects`, {
      method: "POST",
      headers: this.buildHeaders(config.token),
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`GitLab createProject failed: ${response.status} ${detail}`);
    }

    return response.json() as Promise<GitlabProjectPayload>;
  }

  async getNamespaces(
    config: ClientConfig,
    input: { keyword?: string; page: number; pageSize: number },
  ): Promise<{ items: unknown[]; total: number }> {
    const query = new URLSearchParams();
    query.set("page", String(input.page));
    query.set("per_page", String(input.pageSize));
    if (input.keyword) {
      query.set("search", input.keyword);
    }

    const response = await fetch(`${config.baseUrl}/api/v4/groups?${query.toString()}`, {
      headers: this.buildHeaders(config.token),
    });

    if (!response.ok) {
      throw new Error(`GitLab getNamespaces failed: ${response.status}`);
    }

    const items = (await response.json()) as unknown[];
    const totalHeader = response.headers.get("x-total");
    const total = totalHeader ? Number(totalHeader) : items.length;

    return { items, total };
  }

  async findOwnedProjectByPath(
    config: ClientConfig,
    path: string,
    namespaceId?: number,
  ): Promise<GitlabProjectPayload | null> {
    const query = new URLSearchParams();
    query.set("simple", "true");
    query.set("owned", "true");
    query.set("search", path);
    query.set("per_page", "100");

    const response = await fetch(`${config.baseUrl}/api/v4/projects?${query.toString()}`, {
      headers: this.buildHeaders(config.token),
    });

    if (!response.ok) {
      throw new Error(`GitLab findOwnedProjectByPath failed: ${response.status}`);
    }

    const list = (await response.json()) as GitlabProjectPayload[];
    const normalized = path.trim().toLowerCase();
    const matched = list.find(
      (item: any) => {
        const pathMatches =
          item.path?.toLowerCase() === normalized || item.path_with_namespace?.toLowerCase().endsWith(`/${normalized}`);
        if (!pathMatches) {
          return false;
        }

        if (!namespaceId) {
          return true;
        }

        return Number(item.namespace?.id) === namespaceId;
      },
    );

    return matched || null;
  }

  async testConnection(config: ClientConfig): Promise<{ ok: boolean; message: string }> {
    const response = await fetch(`${config.baseUrl}/api/v4/user`, {
      headers: this.buildHeaders(config.token),
    });

    if (!response.ok) {
      return { ok: false, message: `Connection failed: ${response.status}` };
    }

    return { ok: true, message: "Connection succeeded" };
  }

  private buildHeaders(token: string): Record<string, string> {
    return {
      "PRIVATE-TOKEN": token,
      "Content-Type": "application/json",
    };
  }
}
