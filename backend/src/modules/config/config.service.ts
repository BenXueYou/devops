import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import * as XLSX from "xlsx";
import { CreateMenuDto } from "./dto/create-menu.dto";
import { ConfigMenuEntity } from "./entities/config-menu.entity";
import { UpdateMenuDto } from "./dto/update-menu.dto";

export interface MenuItem {
  id: number;
  parentId: number;
  title: string;
  path: string;
  icon: string;
  sort: number;
}

export interface MenuTreeItem extends MenuItem {
  children: MenuTreeItem[];
}

@Injectable()
export class ConfigService {
  constructor(
    @InjectRepository(ConfigMenuEntity)
    private readonly repository: Repository<ConfigMenuEntity>,
  ) {}

  async list(): Promise<MenuItem[]> {
    const menus = await this.repository.find({
      order: {
        sort: "ASC",
        id: "ASC",
      },
    });

    return menus.map((item) => this.toItem(item));
  }

  async create(input: CreateMenuDto): Promise<MenuItem> {
    const entity = this.repository.create({
      parentId: input.parentId ?? 0,
      title: input.title,
      path: input.path,
      icon: input.icon ?? "",
      sort: input.sort ?? 0,
    });

    const saved = await this.repository.save(entity);
    return this.toItem(saved);
  }

  async update(input: UpdateMenuDto): Promise<MenuItem> {
    const old = await this.repository.findOne({ where: { id: input.id } });
    if (!old) {
      throw new NotFoundException(`Menu ${input.id} not found`);
    }

    const updated = this.repository.merge(old, {
      ...old,
      title: input.title ?? old.title,
      path: input.path ?? old.path,
      icon: input.icon ?? old.icon,
      sort: input.sort ?? old.sort,
      parentId: input.parentId ?? old.parentId,
    });

    const saved = await this.repository.save(updated);
    return this.toItem(saved);
  }

  async delete(id: number): Promise<{ deletedIds: number[] }> {
    const exists = await this.repository.exist({ where: { id } });
    if (!exists) {
      throw new NotFoundException(`Menu ${id} not found`);
    }

    const list = await this.list();
    const deletedIds = this.collectChildrenIds(list, id);
    await this.repository.delete({ id: In(deletedIds) });
    return { deletedIds };
  }

  async tree(): Promise<MenuTreeItem[]> {
    return this.buildTree(await this.list(), 0);
  }

  async exportJsonString(): Promise<string> {
    return JSON.stringify(await this.tree(), null, 2);
  }

  async exportExcelBuffer(): Promise<Buffer> {
    const list = await this.list();
    const sheet = XLSX.utils.json_to_sheet(list);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "config_menu");
    return XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx",
    }) as Buffer;
  }

  private buildTree(list: MenuItem[], parentId: number): MenuTreeItem[] {
    return list
      .filter((item) => item.parentId === parentId)
      .map((item) => ({
        ...item,
        children: this.buildTree(list, item.id),
      }));
  }

  private collectChildrenIds(list: MenuItem[], rootId: number): number[] {
    const ids: number[] = [rootId];
    const queue = [rootId];

    while (queue.length > 0) {
      const currentId = queue.shift() as number;
      const children = list.filter((item) => item.parentId === currentId).map((item) => item.id);
      ids.push(...children);
      queue.push(...children);
    }

    return [...new Set(ids)];
  }

  private toItem(entity: ConfigMenuEntity): MenuItem {
    return {
      id: entity.id,
      parentId: entity.parentId,
      title: entity.title,
      path: entity.path,
      icon: entity.icon,
      sort: entity.sort,
    };
  }
}
