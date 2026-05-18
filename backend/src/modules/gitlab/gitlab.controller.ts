import { Controller, Get, Query } from "@nestjs/common";
import { GitlabService } from "./gitlab.service";
import { ok } from "../../shared/response";

@Controller("gitlab")
export class GitlabController {
  constructor(private readonly gitlabService: GitlabService) {}

  @Get("projects")
  projects(@Query("keyword") keyword?: string) {
    return ok(this.gitlabService.getProjects(keyword));
  }

  @Get("branches")
  branches(@Query("projectId") projectId: string) {
    return ok(this.gitlabService.getBranches(projectId));
  }
}
