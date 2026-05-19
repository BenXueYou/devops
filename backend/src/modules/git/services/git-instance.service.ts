import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { CreateInstanceDto } from "../dto/create-instance.dto";
import { UpdateInstanceDto } from "../dto/update-instance.dto";
import { GitInstance, GitInstanceView } from "../models/git-instance.model";
import { GIT_INSTANCE_REPOSITORY, GitInstanceRepository } from "../repositories/git-instance.repository";

@Injectable()
export class GitInstanceService {
  constructor(
    @Inject(GIT_INSTANCE_REPOSITORY)
    private readonly repository: GitInstanceRepository,
  ) {}

  list(): Promise<GitInstanceView[]> {
    return this.repository.findAllViews();
  }

  async create(input: CreateInstanceDto): Promise<GitInstanceView> {
    return this.repository.create({
      name: input.name,
      url: input.url.replace(/\/+$/, ""),
      token: input.token,
    });
  }

  async update(input: UpdateInstanceDto): Promise<GitInstanceView> {
    const instance = await this.repository.update(input.id, {
      name: input.name,
      url: input.url ? input.url.replace(/\/+$/, "") : undefined,
      token: input.token,
    });

    if (!instance) {
      throw new NotFoundException(`Git instance ${input.id} not found`);
    }

    return instance;
  }

  async delete(id: number): Promise<{ id: number }> {
    const deleted = await this.repository.deleteById(id);
    if (!deleted) {
      throw new NotFoundException(`Git instance ${id} not found`);
    }

    return { id };
  }

  async getById(id: number): Promise<GitInstance> {
    const instance = await this.repository.findByIdForUse(id);
    if (!instance) {
      throw new NotFoundException(`Git instance ${id} not found`);
    }

    return instance;
  }
}
