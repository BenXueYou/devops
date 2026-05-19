import { Injectable } from "@nestjs/common";
import { GitProvider } from "../interfaces/git-provider.interface";
import { GitInstance } from "../models/git-instance.model";
import { GitlabProvider } from "../providers/gitlab.provider";

@Injectable()
export class GitProviderFactory {
  constructor(private readonly gitlabProvider: GitlabProvider) {}

  create(instance: GitInstance): GitProvider {
    return this.gitlabProvider.configure({
      baseUrl: instance.url,
      token: instance.token,
      instanceId: instance.id,
    });
  }
}
