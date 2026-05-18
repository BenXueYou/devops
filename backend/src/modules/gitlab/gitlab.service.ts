import { Injectable } from "@nestjs/common";

@Injectable()
export class GitlabService {
  getProjects(keyword?: string) {
    if (!keyword) {
      return [];
    }

    return [];
  }

  getBranches(projectId: string) {
    return [{ projectId, branches: [] }];
  }
}
