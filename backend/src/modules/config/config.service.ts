import { Injectable, NotFoundException } from "@nestjs/common";
import * as XLSX from "xlsx";
import { CreateMenuDto } from "./dto/create-menu.dto";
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
  private menus: MenuItem[] = [];
  private currentId = 1;

  list(): MenuItem[] {
    return [...this.menus].sort((a, b) => a.sort - b.sort || a.id - b.id);
  }

  create(input: CreateMenuDto): MenuItem {
    const item: MenuItem = {
      id: this.currentId,
      parentId: input.parentId ?? 0,
      title: input.title,
      path: input.path,
      icon: input.icon ?? "",
      sort: input.sort ?? 0,
    };

    this.currentId += 1;
    this.menus.push(item);
    return item;
  }

  update(input: UpdateMenuDto): MenuItem {
    const index = this.menus.findIndex((item) => item.id === input.id);
    if (index === -1) {
      throw new NotFoundException(`Menu ${input.id} not found`);
    }

    const old = this.menus[index];
    const updated: MenuItem = {
      ...old,
      title: input.title ?? old.title,
      path: input.path ?? old.path,
      icon: input.icon ?? old.icon,
      sort: input.sort ?? old.sort,
      parentId: input.parentId ?? old.parentId,
    };

    this.menus[index] = updated;
    return updated;
  }

  delete(id: number): { deletedIds: number[] } {
    if (!this.menus.some((item) => item.id === id)) {
      throw new NotFoundException(`Menu ${id} not found`);
    }

    const deletedIds = this.collectChildrenIds(id);
    this.menus = this.menus.filter((item) => !deletedIds.includes(item.id));
    return { deletedIds };
  }

  tree() {
    return this.buildTree(this.list(), 0);
  }

  exportJsonString(): string {
    return JSON.stringify(this.tree(), null, 2);
  }

  exportExcelBuffer(): Buffer {
    const list = this.list();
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

  private collectChildrenIds(rootId: number): number[] {
    const ids: number[] = [rootId];
    const queue = [rootId];

    while (queue.length > 0) {
      const currentId = queue.shift() as number;
      const children = this.menus.filter((item) => item.parentId === currentId).map((item) => item.id);
      ids.push(...children);
      queue.push(...children);
    }

    return [...new Set(ids)];
  }
}
