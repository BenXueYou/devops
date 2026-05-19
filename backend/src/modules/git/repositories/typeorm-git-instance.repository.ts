import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { MemoryCacheService } from "../cache/memory-cache.service";
import { GitInstanceEntity } from "../entities/git-instance.entity";
import { GitInstance, GitInstanceUpdateInput, GitInstanceUpsertInput, GitInstanceView } from "../models/git-instance.model";
import { CryptoService } from "../services/crypto.service";
import { GitInstanceRepository } from "./git-instance.repository";

export class TypeOrmGitInstanceRepository implements GitInstanceRepository {
  constructor(
    @InjectRepository(GitInstanceEntity)
    private readonly repository: Repository<GitInstanceEntity>,
    private readonly cryptoService: CryptoService,
    private readonly cacheService: MemoryCacheService,
  ) {}

  async findAllViews(): Promise<GitInstanceView[]> {
    const instances = await this.repository.find({ order: { id: "ASC" } });
    return instances.map((instance) => this.toView(instance));
  }

  async findByIdForUse(id: number): Promise<GitInstance | null> {
    const instance = await this.repository.findOne({ where: { id } });
    if (!instance) {
      return null;
    }

    return {
      id: instance.id,
      name: instance.name,
      url: instance.url,
      token: this.cryptoService.decrypt(instance.tokenEncrypted),
      createdAt: instance.createdAt.toISOString(),
      updatedAt: instance.updatedAt.toISOString(),
    };
  }

  async create(input: GitInstanceUpsertInput): Promise<GitInstanceView> {
    const instance = this.repository.create({
      name: input.name,
      url: input.url,
      tokenEncrypted: this.cryptoService.encrypt(input.token),
    });

    const saved = await this.repository.save(instance);
    return this.toView(saved);
  }

  async update(id: number, input: GitInstanceUpdateInput): Promise<GitInstanceView | null> {
    const instance = await this.repository.findOne({ where: { id } });
    if (!instance) {
      return null;
    }

    instance.name = input.name ?? instance.name;
    instance.url = input.url ?? instance.url;
    if (input.token) {
      instance.tokenEncrypted = this.cryptoService.encrypt(input.token);
    }

    const saved = await this.repository.save(instance);
    this.cacheService.deleteByPrefix(`gitlab:${id}:`);
    return this.toView(saved);
  }

  async deleteById(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    if (result.affected) {
      this.cacheService.deleteByPrefix(`gitlab:${id}:`);
      return true;
    }

    return false;
  }

  private toView(instance: GitInstanceEntity): GitInstanceView {
    return {
      id: instance.id,
      name: instance.name,
      url: instance.url,
      createdAt: instance.createdAt.toISOString(),
      updatedAt: instance.updatedAt.toISOString(),
    };
  }
}