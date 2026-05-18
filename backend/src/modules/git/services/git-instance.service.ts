import { Injectable, NotFoundException } from "@nestjs/common";
import { CreateInstanceDto } from "../dto/create-instance.dto";
import { UpdateInstanceDto } from "../dto/update-instance.dto";

export interface GitInstance {
  id: number;
  name: string;
  url: string;
  token: string;
  createdAt: string;
  updatedAt: string;
}

export interface GitInstanceView {
  id: number;
  name: string;
  url: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class GitInstanceService {
  private instances: GitInstance[] = [];
  private currentId = 1;

  list(): GitInstanceView[] {
    return this.instances.map((item) => this.toView(item));
  }

  create(input: CreateInstanceDto): GitInstanceView {
    const now = new Date().toISOString();
    const instance: GitInstance = {
      id: this.currentId,
      name: input.name,
      url: input.url.replace(/\/+$/, ""),
      token: input.token,
      createdAt: now,
      updatedAt: now,
    };

    this.currentId += 1;
    this.instances.push(instance);

    return this.toView(instance);
  }

  update(input: UpdateInstanceDto): GitInstanceView {
    const instance = this.getInternal(input.id);
    instance.name = input.name ?? instance.name;
    instance.url = input.url ? input.url.replace(/\/+$/, "") : instance.url;
    instance.token = input.token ?? instance.token;
    instance.updatedAt = new Date().toISOString();
    return this.toView(instance);
  }

  delete(id: number): { id: number } {
    const exists = this.instances.some((item) => item.id === id);
    if (!exists) {
      throw new NotFoundException(`Git instance ${id} not found`);
    }
    this.instances = this.instances.filter((item) => item.id !== id);
    return { id };
  }

  getById(id: number): GitInstance {
    return { ...this.getInternal(id) };
  }

  private getInternal(id: number): GitInstance {
    const instance = this.instances.find((item) => item.id === id);
    if (!instance) {
      throw new NotFoundException(`Git instance ${id} not found`);
    }
    return instance;
  }

  private toView(instance: GitInstance): GitInstanceView {
    return {
      id: instance.id,
      name: instance.name,
      url: instance.url,
      createdAt: instance.createdAt,
      updatedAt: instance.updatedAt,
    };
  }
}
