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
  list() {
    return ok(this.configService.list());
  }

  @Post("create")
  create(@Body() body: CreateMenuDto) {
    return ok(this.configService.create(body));
  }

  @Put("update")
  update(@Body() body: UpdateMenuDto) {
    return ok(this.configService.update(body));
  }

  @Delete("delete")
  delete(@Body() body: DeleteMenuDto) {
    return ok(this.configService.delete(body.id));
  }

  @Get("tree")
  tree() {
    return ok(this.configService.tree());
  }

  @Get("export/json")
  exportJson(@Res() res: Response) {
    const jsonText = this.configService.exportJsonString();
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="menu.json"');
    res.send(jsonText);
  }

  @Get("export/excel")
  exportExcel(@Res() res: Response) {
    const fileBuffer = this.configService.exportExcelBuffer();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", 'attachment; filename="menu.xlsx"');
    res.send(fileBuffer);
  }
}
