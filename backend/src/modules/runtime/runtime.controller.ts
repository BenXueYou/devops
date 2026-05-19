import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Res, StreamableFile } from "@nestjs/common";
import { createReadStream } from "fs";
import { Response } from "express";
import { ok } from "../../shared/response";
import { CreateRuntimeTaskDto } from "./dto/create-runtime-task.dto";
import { GeneratePlanDto } from "./dto/generate-plan.dto";
import { RuntimeService } from "./runtime.service";

@Controller("runtime")
export class RuntimeController {
  constructor(private readonly runtimeService: RuntimeService) {}

  @Post("plan")
  async generatePlan(@Body() body: GeneratePlanDto) {
    return ok(await this.runtimeService.generatePlan(body));
  }

  @Post("validate")
  async validatePlan(@Body() body: GeneratePlanDto) {
    return ok(await this.runtimeService.validatePlan(body));
  }

  @Post("tasks")
  async createTask(@Body() body: CreateRuntimeTaskDto) {
    return ok(await this.runtimeService.createTask(body));
  }

  @Get("tasks")
  async listTasks() {
    return ok(await this.runtimeService.listTasks());
  }

  @Get("tasks/:id")
  async getTaskById(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.getTaskById(id));
  }

  @Get("tasks/:id/events")
  async getTaskEvents(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.getTaskEvents(id));
  }

  @Get("tasks/:id/logs")
  async getTaskLogs(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.getTaskLogs(id));
  }

  @Post("tasks/:id/execute")
  async executeTask(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.executeTask(id));
  }

  @Post("tasks/:id/cleanup")
  async cleanupTask(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.cleanupTaskWorkspace(id));
  }

  @Delete("tasks/:id")
  async deleteTask(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.deleteTask(id));
  }

  @Get("workspaces")
  async listWorkspaces() {
    return ok(await this.runtimeService.listWorkspaces());
  }

  @Get("workspaces/:id")
  async getWorkspaceById(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.getWorkspaceById(id));
  }

  @Post("workspaces/:id/reopen")
  async reopenWorkspace(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.reopenWorkspace(id));
  }

  @Post("workspaces/:id/archive")
  async archiveWorkspace(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.archiveWorkspace(id));
  }

  @Post("workspaces/:id/favorite")
  async setWorkspaceFavorite(@Param("id", ParseIntPipe) id: number, @Body() body: { favorite: boolean }) {
    return ok(await this.runtimeService.setWorkspaceFavorite(id, !!body.favorite));
  }

  @Post("workspaces/:id/open")
  async openWorkspace(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.openWorkspace(id));
  }

  @Post("workspaces/:id/open-terminal")
  async openWorkspaceTerminal(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.openWorkspaceTerminal(id));
  }

  @Post("workspaces/:id/sync")
  async syncWorkspace(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.runtimeService.syncWorkspace(id));
  }

  @Post("workspaces/:id/push")
  async pushWorkspace(
    @Param("id", ParseIntPipe) id: number,
    @Body() body: { projectName?: string; projectPath?: string; branch?: string; namespaceId?: number },
  ) {
    return ok(await this.runtimeService.pushWorkspace(id, body || {}));
  }

  @Get("workspaces/:id/download")
  async downloadWorkspace(
    @Param("id", ParseIntPipe) id: number,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const pkg = await this.runtimeService.getArchivedWorkspacePackage(id);
    const stream = createReadStream(pkg.zipPath);

    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(pkg.fileName)}`);

    return new StreamableFile(stream);
  }
}