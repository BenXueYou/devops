import { Body, Controller, Delete, Get, Post, Put, Query } from "@nestjs/common";
import { WorkspaceService } from "./workspace.service";
import { ok } from "../../shared/response";
import { CreateBlueprintDto } from "./dto/create-blueprint.dto";
import { DeleteBlueprintDto } from "./dto/delete-blueprint.dto";
import { ImportBlueprintDto } from "./dto/import-blueprint.dto";
import { UpdateBlueprintDto } from "./dto/update-blueprint.dto";

@Controller("workspace")
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceService) {}

  @Get("blueprints")
  async listBlueprints() {
    return ok(await this.workspaceService.list());
  }

  @Post("blueprints")
  async createBlueprint(@Body() body: CreateBlueprintDto) {
    return ok(await this.workspaceService.create(body));
  }

  @Put("blueprints")
  async updateBlueprint(@Body() body: UpdateBlueprintDto) {
    return ok(await this.workspaceService.update(body));
  }

  @Delete("blueprints")
  async deleteBlueprint(@Body() body: DeleteBlueprintDto) {
    return ok(await this.workspaceService.delete(body.id));
  }

  @Get("blueprints/export/json")
  async exportJson(@Query("id") id: string) {
    return ok(await this.workspaceService.exportJson(Number(id)));
  }

  @Post("blueprints/import/json")
  async importJson(@Body() body: ImportBlueprintDto) {
    return ok(await this.workspaceService.importJson(body));
  }
}
