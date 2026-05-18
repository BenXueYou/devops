import { Injectable } from "@nestjs/common";

interface ClientConfig {
  baseUrl: string;
  token: string;
}

@Injectable()
export class GitlabClient {
  async getProjects(
    config: ClientConfig,
    input: { keyword?: string; page: number; pageSize: number },
  ): Promise<{ items: unknown[]; total: number }> {
    const query = new URLSearchParams();
    query.set("simple", "true");
    query.set("page", String(input.page));
    query.set("per_page", String(input.pageSize));
    if (input.keyword) {
      query.set("search", input.keyword);
    }

    const response = await fetch(`${config.baseUrl}/api/v4/projects?${query.toString()}`, {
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
    query.set("per_page", String(input.pageSize));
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
