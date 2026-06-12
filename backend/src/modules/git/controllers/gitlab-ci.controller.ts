import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from "@nestjs/common";
import { ok } from "../../../shared/response";
import { CiBuildTaskQueryDto } from "../dto/ci-build-task-query.dto";
import { TriggerCiBuildDto } from "../dto/trigger-ci-build.dto";
import { CiBuildService } from "../services/ci-build.service";

@Controller("gitlab/ci")
export class GitlabCiController {
  constructor(private readonly ciBuildService: CiBuildService) {}

  @Get("tasks")
  async tasks(@Query() query: CiBuildTaskQueryDto) {
    return ok(
      await this.ciBuildService.list({
        instanceId: query.instanceId,
        page: query.page,
        pageSize: query.pageSize,
      }),
    );
  }

  @Get("tasks/:id")
  async task(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.ciBuildService.getById(id));
  }

  @Post("tasks")
  async trigger(@Body() body: TriggerCiBuildDto) {
    return ok(await this.ciBuildService.trigger(body));
  }

  @Post("tasks/:id/refresh")
  async refresh(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.ciBuildService.refresh(id));
  }

  @Post("tasks/:id/rebuild")
  async rebuild(@Param("id", ParseIntPipe) id: number) {
    return ok(await this.ciBuildService.rebuild(id));
  }

  @Post("tasks/:id/projects/:projectRowId/retry")
  async retryProject(
    @Param("id", ParseIntPipe) id: number,
    @Param("projectRowId", ParseIntPipe) projectRowId: number,
  ) {
    return ok(await this.ciBuildService.retryProject(id, projectRowId));
  }
}
