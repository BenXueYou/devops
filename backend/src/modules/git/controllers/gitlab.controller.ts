import { Body, Controller, Delete, Get, Post, Put, Query } from "@nestjs/common";
import { ok } from "../../../shared/response";
import { BranchesQueryDto } from "../dto/branches-query.dto";
import { CreateInstanceDto } from "../dto/create-instance.dto";
import { DeleteInstanceDto } from "../dto/delete-instance.dto";
import { ProjectsQueryDto } from "../dto/projects-query.dto";
import { TestConnectionQueryDto } from "../dto/test-connection-query.dto";
import { UpdateInstanceDto } from "../dto/update-instance.dto";
import { GitInstanceService } from "../services/git-instance.service";
import { GitProviderFactory } from "../services/git-provider.factory";

@Controller("gitlab")
export class GitlabController {
  constructor(
    private readonly instanceService: GitInstanceService,
    private readonly providerFactory: GitProviderFactory,
  ) {}

  @Get("instances")
  instances() {
    return ok(this.instanceService.list());
  }

  @Post("instances")
  createInstance(@Body() body: CreateInstanceDto) {
    return ok(this.instanceService.create(body));
  }

  @Put("instances")
  updateInstance(@Body() body: UpdateInstanceDto) {
    return ok(this.instanceService.update(body));
  }

  @Delete("instances")
  deleteInstance(@Body() body: DeleteInstanceDto) {
    return ok(this.instanceService.delete(body.id));
  }

  @Get("instances/test")
  async testConnection(@Query() query: TestConnectionQueryDto) {
    const instance = this.instanceService.getById(query.instanceId);
    const provider = this.providerFactory.create(instance);
    return ok(await provider.testConnection());
  }

  @Get("projects")
  async projects(@Query() query: ProjectsQueryDto) {
    const instance = this.instanceService.getById(query.instanceId);
    const provider = this.providerFactory.create(instance);
    return ok(
      await provider.getProjects({
        keyword: query.keyword,
        page: query.page,
        pageSize: query.pageSize,
      }),
    );
  }

  @Get("branches")
  async branches(@Query() query: BranchesQueryDto) {
    const instance = this.instanceService.getById(query.instanceId);
    const provider = this.providerFactory.create(instance);
    return ok(
      await provider.getBranches({
        projectId: query.projectId,
        keyword: query.keyword,
        page: query.page,
        pageSize: query.pageSize,
      }),
    );
  }
}
