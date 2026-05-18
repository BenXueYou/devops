import { Body, Controller, Get, Post } from "@nestjs/common";
import { WorkspaceService } from "./workspace.service";
import { ok } from "../../shared/response";

@Controller("workspace")
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceService) {}

  @Get("list")
  list() {
    return ok(this.workspaceService.list());
  }

  @Post("create")
  create(@Body() body: { name: string; projects: Array<{ name: string; branch: string }> }) {
    return ok(this.workspaceService.create(body));
  }
}
