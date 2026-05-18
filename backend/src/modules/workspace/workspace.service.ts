import { Injectable } from "@nestjs/common";

@Injectable()
export class WorkspaceService {
  list() {
    return [];
  }

  create(input: { name: string; projects: Array<{ name: string; branch: string }> }) {
    return {
      ...input,
      id: Date.now(),
      status: "created",
    };
  }
}
