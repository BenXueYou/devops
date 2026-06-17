import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Res } from "@nestjs/common";
import { Response } from "express";
import { ConfigService } from "./config.service";
import { ok } from "../../shared/response";
import { CreateMenuDto } from "./dto/create-menu.dto";
import { UpdateMenuDto } from "./dto/update-menu.dto";
import { DeleteMenuDto } from "./dto/delete-menu.dto";
import { PublishMenuVersionDto } from "./dto/publish-menu-version.dto";

@Controller("config")
export class ConfigController {
  constructor(private readonly configService: ConfigService) {}

  @Get("products")
  async products() {
    return ok(await this.configService.products());
  }

  @Post("products")
  async createProduct(@Body() body: unknown) {
    return ok(await this.configService.createProduct(body as Record<string, unknown>));
  }

  @Put("products/:id")
  async updateProduct(@Param("id", ParseIntPipe) id: number, @Body() body: unknown) {
    return ok(await this.configService.updateProduct(id, body as Record<string, unknown>));
  }

  @Delete("products/:id")
  async deleteProduct(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.configService.deleteProduct(id));
  }

  @Get("products/:productId/versions")
  async versions(@Param("productId", ParseIntPipe) productId: number) {
    return ok(await this.configService.versions(productId));
  }

  @Post("products/:productId/versions")
  async createVersion(@Param("productId", ParseIntPipe) productId: number, @Body() body: unknown) {
    return ok(await this.configService.createVersion(productId, body as Record<string, unknown>));
  }

  @Put("versions/:versionId")
  async updateVersion(@Param("versionId", ParseIntPipe) versionId: number, @Body() body: unknown) {
    return ok(await this.configService.updateVersion(versionId, body as Record<string, unknown>));
  }

  @Delete("versions/:versionId")
  async deleteVersion(@Param("versionId", ParseIntPipe) versionId: number) {
    return ok(await this.configService.deleteVersion(versionId));
  }

  @Post("versions/:versionId/copy")
  async copyVersion(@Param("versionId", ParseIntPipe) versionId: number, @Body() body: unknown) {
    return ok(await this.configService.copyVersion(versionId, body as Record<string, unknown>));
  }

  @Post("versions/:versionId/publish")
  async publishVersion(@Param("versionId", ParseIntPipe) versionId: number, @Body() body: PublishMenuVersionDto) {
    return ok(await this.configService.publishVersion(versionId, body));
  }

  @Get("publish/defaults")
  async publishDefaults() {
    return ok(this.configService.getPublishDefaults());
  }

  @Post("versions/:versionId/set-default")
  async setDefaultVersion(@Param("versionId", ParseIntPipe) versionId: number) {
    return ok(await this.configService.setDefaultVersion(versionId));
  }

  @Post("versions/:versionId/deprecate")
  async deprecateVersion(@Param("versionId", ParseIntPipe) versionId: number) {
    return ok(await this.configService.deprecateVersion(versionId));
  }

  @Get("list")
  async list() {
    return ok(await this.configService.list());
  }

  @Get("products/:productId/versions/:versionId/list")
  async scopedList(@Param("productId", ParseIntPipe) productId: number, @Param("versionId", ParseIntPipe) versionId: number) {
    return ok(await this.configService.list({ productId, versionId }));
  }

  @Post("create")
  async create(@Body() body: CreateMenuDto) {
    return ok(await this.configService.create(body));
  }

  @Post("products/:productId/versions/:versionId/create")
  async scopedCreate(
    @Param("productId", ParseIntPipe) productId: number,
    @Param("versionId", ParseIntPipe) versionId: number,
    @Body() body: CreateMenuDto,
  ) {
    return ok(await this.configService.create(body, { productId, versionId }));
  }

  @Put("update")
  async update(@Body() body: UpdateMenuDto) {
    return ok(await this.configService.update(body));
  }

  @Put("products/:productId/versions/:versionId/update")
  async scopedUpdate(
    @Param("productId", ParseIntPipe) productId: number,
    @Param("versionId", ParseIntPipe) versionId: number,
    @Body() body: UpdateMenuDto,
  ) {
    return ok(await this.configService.update(body, { productId, versionId }));
  }

  @Delete("delete")
  async delete(@Body() body: DeleteMenuDto) {
    return ok(await this.configService.delete(body.id));
  }

  @Delete("products/:productId/versions/:versionId/delete")
  async scopedDelete(
    @Param("productId", ParseIntPipe) productId: number,
    @Param("versionId", ParseIntPipe) versionId: number,
    @Body() body: DeleteMenuDto,
  ) {
    return ok(await this.configService.delete(body.id, { productId, versionId }));
  }

  @Get("tree")
  async tree() {
    return ok(await this.configService.tree());
  }

  @Get("products/:productId/versions/:versionId/tree")
  async scopedTree(@Param("productId", ParseIntPipe) productId: number, @Param("versionId", ParseIntPipe) versionId: number) {
    return ok(await this.configService.tree({ productId, versionId }));
  }

  @Get("export/json")
  async exportJson(@Res() res: Response) {
    const jsonText = await this.configService.exportJsonString();
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="menu-data.json"');
    res.send(jsonText);
  }

  @Get("products/:productId/versions/:versionId/export/json")
  async scopedExportJson(
    @Param("productId", ParseIntPipe) productId: number,
    @Param("versionId", ParseIntPipe) versionId: number,
    @Res() res: Response,
  ) {
    const jsonText = await this.configService.exportJsonString({ productId, versionId });
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="menu-data.json"');
    res.send(jsonText);
  }

  @Post("import/json")
  async importJson(@Body() body: unknown) {
    return ok(await this.configService.importJson(body));
  }

  @Post("products/:productId/versions/:versionId/import/json")
  async scopedImportJson(
    @Param("productId", ParseIntPipe) productId: number,
    @Param("versionId", ParseIntPipe) versionId: number,
    @Body() body: unknown,
  ) {
    return ok(await this.configService.importJson(body, { productId, versionId }));
  }

  @Get("export/excel")
  async exportExcel(@Res() res: Response) {
    const fileBuffer = await this.configService.exportExcelBuffer();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="menu.xlsx"');
    res.send(fileBuffer);
  }

  @Get("products/:productId/versions/:versionId/export/excel")
  async scopedExportExcel(
    @Param("productId", ParseIntPipe) productId: number,
    @Param("versionId", ParseIntPipe) versionId: number,
    @Res() res: Response,
  ) {
    const fileBuffer = await this.configService.exportExcelBuffer({ productId, versionId });
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="menu.xlsx"');
    res.send(fileBuffer);
  }
}
