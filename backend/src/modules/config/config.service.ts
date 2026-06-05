import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import * as XLSX from "xlsx";
import { CreateMenuDto } from "./dto/create-menu.dto";
import { ConfigMenuEntity } from "./entities/config-menu.entity";
import { UpdateMenuDto } from "./dto/update-menu.dto";
import { ALLOWED_PARENT_TYPES, MAX_MENU_DEPTH, MENU_TYPES, MenuType, getParentTypeError } from "./menu-rules";

export interface MenuItem {
  id: number;
  parentId: number;
  title: string;
  type: MenuType;
  path: string;
  permissionCode: string;
  icon: string;
  sort: number;
  enabled: boolean;
  effectiveEnabled: boolean;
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

    return this.withEffectiveEnabled(menus.map((item) => this.toItem(item)));
  }

  async create(input: CreateMenuDto): Promise<MenuItem> {
    const parentId = input.parentId ?? 0;
    const type = input.type;
    await this.validateMenuRelation({
      parentId,
      type,
      path: input.path ?? "",
      permissionCode: input.permissionCode ?? "",
    });

    const entity = this.repository.create({
      parentId,
      title: input.title,
      type,
      path: input.path ?? "",
      permissionCode: input.permissionCode ?? "",
      icon: input.icon ?? "",
      sort: input.sort ?? 0,
      enabled: input.enabled ?? true,
    });

    const saved = await this.repository.save(entity);
    return (await this.list()).find((item) => item.id === saved.id) as MenuItem;
  }

  async update(input: UpdateMenuDto): Promise<MenuItem> {
    const old = await this.repository.findOne({ where: { id: input.id } });
    if (!old) {
      throw new NotFoundException(`Menu ${input.id} not found`);
    }

    const next = {
      ...old,
      title: input.title ?? old.title,
      type: input.type ?? old.type,
      path: input.path ?? old.path,
      permissionCode: input.permissionCode ?? old.permissionCode,
      icon: input.icon ?? old.icon,
      sort: input.sort ?? old.sort,
      parentId: input.parentId ?? old.parentId,
      enabled: input.enabled ?? old.enabled,
    };

    await this.validateMenuRelation({
      id: old.id,
      parentId: next.parentId,
      type: next.type,
      path: next.path,
      permissionCode: next.permissionCode,
    });

    const updated = this.repository.merge(old, next);

    const saved = await this.repository.save(updated);
    return (await this.list()).find((item) => item.id === saved.id) as MenuItem;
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
    const sheet = XLSX.utils.json_to_sheet(
      list.map((item) => ({
        id: item.id,
        parentId: item.parentId,
        title: item.title,
        type: item.type,
        path: item.path,
        permissionCode: item.permissionCode,
        icon: item.icon,
        sort: item.sort,
        enabled: item.enabled,
        effectiveEnabled: item.effectiveEnabled,
      })),
    );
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

  private async validateMenuRelation(input: {
    id?: number;
    parentId: number;
    type: MenuType;
    path: string;
    permissionCode: string;
  }) {
    if (!MENU_TYPES.includes(input.type)) {
      throw new BadRequestException("菜单类型无效");
    }

    if (input.type === "menu" && !input.path.trim()) {
      throw new BadRequestException("菜单路由路径不能为空");
    }

    if (input.type === "button" && !input.permissionCode.trim()) {
      throw new BadRequestException("按钮权限码不能为空");
    }

    if (input.id && input.parentId === input.id) {
      throw new BadRequestException("上级菜单不能选择自身");
    }

    const menus = await this.repository.find();
    const parentType = input.parentId === 0 ? "root" : menus.find((item) => item.id === input.parentId)?.type;

    if (!parentType) {
      throw new BadRequestException("上级菜单不存在");
    }

    if (!ALLOWED_PARENT_TYPES[input.type].includes(parentType)) {
      throw new BadRequestException(getParentTypeError(input.type));
    }

    if (input.id && this.isDescendant(menus, input.id, input.parentId)) {
      throw new BadRequestException("上级菜单不能选择当前菜单的子孙节点");
    }

    const parentDepth = input.parentId === 0 ? 0 : this.getDepth(menus, input.parentId);
    const subtreeDepth = input.id ? this.getSubtreeDepth(menus, input.id) : 1;
    if (parentDepth + subtreeDepth > MAX_MENU_DEPTH) {
      throw new BadRequestException(`菜单层级不能超过 ${MAX_MENU_DEPTH} 层`);
    }
  }

  private withEffectiveEnabled(list: MenuItem[]): MenuItem[] {
    const byParent = new Map<number, MenuItem[]>();
    for (const item of list) {
      byParent.set(item.parentId, [...(byParent.get(item.parentId) ?? []), item]);
    }

    const effective = new Map<number, boolean>();
    const visit = (item: MenuItem, parentEnabled: boolean) => {
      const value = parentEnabled && item.enabled;
      effective.set(item.id, value);
      for (const child of byParent.get(item.id) ?? []) {
        visit(child, value);
      }
    };

    for (const root of byParent.get(0) ?? []) {
      visit(root, true);
    }

    return list.map((item) => ({
      ...item,
      effectiveEnabled: effective.get(item.id) ?? item.enabled,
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
      type: entity.type ?? "menu",
      path: entity.path,
      permissionCode: entity.permissionCode ?? "",
      icon: entity.icon,
      sort: entity.sort,
      enabled: entity.enabled ?? true,
      effectiveEnabled: entity.enabled ?? true,
    };
  }

  private isDescendant(list: ConfigMenuEntity[], rootId: number, targetId: number): boolean {
    if (targetId === 0) {
      return false;
    }
    const queue = [rootId];
    while (queue.length > 0) {
      const currentId = queue.shift() as number;
      const children = list.filter((item) => item.parentId === currentId).map((item) => item.id);
      if (children.includes(targetId)) {
        return true;
      }
      queue.push(...children);
    }
    return false;
  }

  private getDepth(list: ConfigMenuEntity[], id: number): number {
    let depth = 0;
    let current = list.find((item) => item.id === id);
    const visited = new Set<number>();

    while (current) {
      if (visited.has(current.id)) {
        throw new BadRequestException("菜单层级存在循环引用");
      }
      visited.add(current.id);
      depth += 1;
      current = current.parentId === 0 ? undefined : list.find((item) => item.id === current?.parentId);
    }

    return depth;
  }

  private getSubtreeDepth(list: ConfigMenuEntity[], rootId: number): number {
    const children = list.filter((item) => item.parentId === rootId);
    if (children.length === 0) {
      return 1;
    }
    return 1 + Math.max(...children.map((child) => this.getSubtreeDepth(list, child.id)));
  }
}
