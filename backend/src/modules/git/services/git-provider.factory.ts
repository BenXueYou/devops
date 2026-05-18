import { Injectable } from "@nestjs/common";
import { GitInstance } from "./git-instance.service";
import { GitProvider } from "../interfaces/git-provider.interface";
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
