import { Body, Controller, Delete, Get, Post, Put, Res } from "@nestjs/common";
import { Response } from "express";
import { ConfigService } from "./config.service";
import { ok } from "../../shared/response";
import { CreateMenuDto } from "./dto/create-menu.dto";
import { UpdateMenuDto } from "./dto/update-menu.dto";
import { DeleteMenuDto } from "./dto/delete-menu.dto";

@Controller("config")
export class ConfigController {
  constructor(private readonly configService: ConfigService) {}

  @Get("list")
  async list() {
    return ok(await this.configService.list());
  }

  @Post("create")
  async create(@Body() body: CreateMenuDto) {
    return ok(await this.configService.create(body));
  }

  @Put("update")
  async update(@Body() body: UpdateMenuDto) {
    return ok(await this.configService.update(body));
  }

  @Delete("delete")
  async delete(@Body() body: DeleteMenuDto) {
    return ok(await this.configService.delete(body.id));
  }

  @Get("tree")
  async tree() {
    return ok(await this.configService.tree());
  }

  @Get("export/json")
  async exportJson(@Res() res: Response) {
    const jsonText = await this.configService.exportJsonString();
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="menu.json"');
    res.send(jsonText);
  }

  @Get("export/excel")
  async exportExcel(@Res() res: Response) {
    const fileBuffer = await this.configService.exportExcelBuffer();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", 'attachment; filename="menu.xlsx"');
    res.send(fileBuffer);
  }
}
