import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import * as XLSX from "xlsx";
import { CreateMenuDto } from "./dto/create-menu.dto";
import { ConfigMenuEntity } from "./entities/config-menu.entity";
import { ConfigMenuVersionEntity, MenuConfigVersionStatus } from "./entities/config-menu-version.entity";
import { ConfigProductEntity } from "./entities/config-product.entity";
import { UpdateMenuDto } from "./dto/update-menu.dto";
import { ALLOWED_PARENT_TYPES, MAX_MENU_DEPTH, MENU_TYPES, MenuType, getParentTypeError } from "./menu-rules";
import { PublishMenuVersionDto } from "./dto/publish-menu-version.dto";
import { MenuPublishResult, MenuPublishService } from "./menu-publish.service";

const DEFAULT_PRODUCT_CODE = "default-product";
const DEFAULT_VERSION = "1.0.0";

export interface MenuItem {
  id: number;
  uuid: number | string;
  __id: string;
  _id: string;
  productId: number;
  versionId: number;
  parentId: number;
  title: string;
  name: string;
  type: MenuType;
  appId: string;
  appName: string;
  path: string;
  permission: string;
  permissionCode: string;
  __appId: string | null;
  menuId: number | null;
  buttonId: number | null;
  dirId: number | null;
  icon: string;
  sort: number;
  enabled: boolean;
  effectiveEnabled: boolean;
}

export interface MenuTreeItem extends MenuItem {
  children: MenuTreeItem[];
}

interface MenuContext {
  productId: number;
  versionId: number;
}

interface RuntimeAppMenu {
  appId: string;
  appName: string;
  name: string;
  version: string;
  uuid?: string;
  __id?: string;
  __appId?: string;
  children: RuntimeMenuNode[];
}

interface RuntimeMenuNode {
  name: string;
  type: "DIR" | "MENU" | "BUTTON";
  path?: string;
  permission?: string;
  icon?: string;
  sort?: number;
  visible?: boolean;
  uuid?: string;
  __id?: string;
  __appId?: string;
  dirId?: number;
  menuId?: number;
  buttonId?: number;
  children?: RuntimeMenuNode[];
}

export interface PublishMenuVersionResult {
  version: ConfigMenuVersionEntity;
  publish: MenuPublishResult;
}

type ImportMenuNode = Record<string, unknown> & {
  children?: ImportMenuNode[];
  parentType?: MenuType | "root";
};

@Injectable()
export class ConfigService {
  constructor(
    @InjectRepository(ConfigMenuEntity)
    private readonly repository: Repository<ConfigMenuEntity>,
    @InjectRepository(ConfigProductEntity)
    private readonly productRepository: Repository<ConfigProductEntity>,
    @InjectRepository(ConfigMenuVersionEntity)
    private readonly versionRepository: Repository<ConfigMenuVersionEntity>,
    private readonly menuPublishService: MenuPublishService,
  ) {}

  async products(): Promise<ConfigProductEntity[]> {
    await this.ensureDefaultContext();
    return this.productRepository.find({ order: { id: "ASC" } });
  }

  async createProduct(input: Partial<ConfigProductEntity>): Promise<ConfigProductEntity> {
    const code = String(input.code ?? "").trim();
    const name = String(input.name ?? "").trim();
    if (!code || !name) {
      throw new BadRequestException("产品编码和名称不能为空");
    }
    if (await this.productRepository.exist({ where: { code } })) {
      throw new BadRequestException("产品编码已存在");
    }
    const product = await this.productRepository.save(
      this.productRepository.create({
        code,
        name,
        description: String(input.description ?? ""),
        enabled: input.enabled ?? true,
      }),
    );
    await this.createVersion(product.id, { version: DEFAULT_VERSION, name: "默认菜单版本", isDefault: true });
    return product;
  }

  async updateProduct(id: number, input: Partial<ConfigProductEntity>): Promise<ConfigProductEntity> {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    const code = input.code === undefined ? product.code : String(input.code).trim();
    const name = input.name === undefined ? product.name : String(input.name).trim();
    if (!code || !name) {
      throw new BadRequestException("产品编码和名称不能为空");
    }
    const duplicate = await this.productRepository.findOne({ where: { code } });
    if (duplicate && duplicate.id !== id) {
      throw new BadRequestException("产品编码已存在");
    }
    return this.productRepository.save({
      ...product,
      code,
      name,
      description: input.description === undefined ? product.description : String(input.description ?? ""),
      enabled: input.enabled ?? product.enabled,
    });
  }

  async deleteProduct(id: number): Promise<{ deletedId: number }> {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    await this.repository.manager.transaction(async (manager) => {
      await manager.delete(ConfigMenuEntity, { productId: id });
      await manager.delete(ConfigMenuVersionEntity, { productId: id });
      await manager.delete(ConfigProductEntity, { id });
    });
    return { deletedId: id };
  }

  async versions(productId: number): Promise<ConfigMenuVersionEntity[]> {
    await this.ensureProduct(productId);
    return this.versionRepository.find({ where: { productId }, order: { isDefault: "DESC", id: "DESC" } });
  }

  async createVersion(productId: number, input: Partial<ConfigMenuVersionEntity>): Promise<ConfigMenuVersionEntity> {
    await this.ensureProduct(productId);
    const version = String(input.version ?? "").trim();
    const name = String(input.name ?? version).trim();
    if (!version || !name) {
      throw new BadRequestException("版本号和版本名称不能为空");
    }
    if (await this.versionRepository.exist({ where: { productId, version } })) {
      throw new BadRequestException("版本号已存在");
    }
    return this.repository.manager.transaction(async (manager) => {
      if (input.isDefault) {
        await manager.update(ConfigMenuVersionEntity, { productId }, { isDefault: false });
      }
      return manager.save(ConfigMenuVersionEntity, {
        productId,
        version,
        name,
        status: input.status ?? "draft",
        baseVersionId: input.baseVersionId ?? null,
        isDefault: input.isDefault ?? false,
      });
    });
  }

  async updateVersion(versionId: number, input: Partial<ConfigMenuVersionEntity>): Promise<ConfigMenuVersionEntity> {
    const version = await this.versionRepository.findOne({ where: { id: versionId } });
    if (!version) {
      throw new NotFoundException(`Version ${versionId} not found`);
    }
    const nextVersionNo = input.version === undefined ? version.version : String(input.version).trim();
    const name = input.name === undefined ? version.name : String(input.name).trim();
    if (!nextVersionNo || !name) {
      throw new BadRequestException("版本号和版本名称不能为空");
    }
    const duplicate = await this.versionRepository.findOne({ where: { productId: version.productId, version: nextVersionNo } });
    if (duplicate && duplicate.id !== versionId) {
      throw new BadRequestException("版本号已存在");
    }
    return this.versionRepository.save({
      ...version,
      version: nextVersionNo,
      name,
      status: (input.status ?? version.status) as MenuConfigVersionStatus,
    });
  }

  async deleteVersion(versionId: number): Promise<{ deletedId: number }> {
    const version = await this.ensureVersionById(versionId);
    if (version.isDefault) {
      throw new BadRequestException("默认版本不能删除");
    }
    await this.repository.manager.transaction(async (manager) => {
      await manager.delete(ConfigMenuEntity, { productId: version.productId, versionId });
      await manager.delete(ConfigMenuVersionEntity, { id: versionId });
    });
    return { deletedId: versionId };
  }

  async copyVersion(versionId: number, input: Partial<ConfigMenuVersionEntity>): Promise<ConfigMenuVersionEntity> {
    const source = await this.ensureVersionById(versionId);
    const next = await this.createVersion(source.productId, {
      version: input.version,
      name: input.name,
      baseVersionId: source.id,
      status: "draft",
      isDefault: false,
    });

    await this.repository.manager.transaction(async (manager) => {
      const menus = await manager.find(ConfigMenuEntity, {
        where: { productId: source.productId, versionId: source.id },
        order: { parentId: "ASC", sort: "ASC", id: "ASC" },
      });
      const oldToNew = new Map<number, number>();
      const pending = [...menus];
      while (pending.length > 0) {
        const menu = pending.shift() as ConfigMenuEntity;
        if (menu.parentId !== 0 && !oldToNew.has(menu.parentId)) {
          pending.push(menu);
          continue;
        }
        const saved = await manager.save(ConfigMenuEntity, {
          productId: source.productId,
          versionId: next.id,
          parentId: menu.parentId === 0 ? 0 : oldToNew.get(menu.parentId),
          title: menu.title,
          type: menu.type,
          appId: menu.appId ?? "",
          appName: menu.appName ?? "",
          stableId: menu.stableId ?? "",
          path: menu.path,
          permissionCode: menu.permissionCode ?? "",
          icon: menu.icon ?? "",
          sort: menu.sort,
          enabled: menu.enabled,
        });
        oldToNew.set(menu.id, saved.id);
      }
    });

    return next;
  }

  getPublishDefaults() {
    return this.menuPublishService.getDefaults();
  }

  async publishVersion(versionId: number, input: PublishMenuVersionDto = {}): Promise<PublishMenuVersionResult> {
    const version = await this.ensureVersionById(versionId);
    if (version.status !== "draft") {
      throw new BadRequestException("只有草稿版本允许发布");
    }
    const product = await this.ensureProduct(version.productId);
    const target = this.menuPublishService.resolveTarget(input);
    const jsonText = await this.exportRuntimeMenuJsonString({ productId: product.id, versionId: version.id });
    const publish = await this.menuPublishService.publish(
      target,
      jsonText,
      `chore: publish menu data ${product.code}@${version.version}`,
    );
    const publishedVersion = await this.versionRepository.save({ ...version, status: "published", publishedAt: new Date() });
    return { version: publishedVersion, publish };
  }

  async setDefaultVersion(versionId: number): Promise<ConfigMenuVersionEntity> {
    const version = await this.ensureVersionById(versionId);
    return this.repository.manager.transaction(async (manager) => {
      await manager.update(ConfigMenuVersionEntity, { productId: version.productId }, { isDefault: false });
      await manager.update(ConfigMenuVersionEntity, { id: versionId }, { isDefault: true });
      return manager.findOneByOrFail(ConfigMenuVersionEntity, { id: versionId });
    });
  }

  async deprecateVersion(versionId: number): Promise<ConfigMenuVersionEntity> {
    const version = await this.ensureVersionById(versionId);
    if (version.isDefault) {
      throw new BadRequestException("默认版本不能废弃");
    }
    return this.versionRepository.save({ ...version, status: "deprecated" });
  }

  async list(context?: Partial<MenuContext>): Promise<MenuItem[]> {
    const ctx = await this.resolveContext(context);
    const menus = await this.repository.find({
      where: { productId: ctx.productId, versionId: ctx.versionId },
      order: { sort: "ASC", id: "ASC" },
    });

    return this.withDerivedIds(this.withEffectiveEnabled(menus.map((item) => this.toItem(item))));
  }

  async create(input: CreateMenuDto, context?: Partial<MenuContext>): Promise<MenuItem> {
    const ctx = await this.resolveContext(context);
    const parentId = input.parentId ?? 0;
    const type = input.type;
    await this.validateMenuRelation({
      ...ctx,
      parentId,
      type,
      appId: input.appId ?? "",
      appName: input.appName ?? input.title ?? "",
      path: input.path ?? "",
      permission: this.getInputPermission(input),
    });

    const entity = this.repository.create({
      ...ctx,
      parentId,
      title: input.title,
      type,
      appId: (input.appId ?? "").trim(),
      appName: type === "APP" ? (input.appName ?? input.title ?? "").trim() : "",
      stableId: "",
      path: input.path ?? "",
      permissionCode: this.getInputPermission(input),
      icon: input.icon ?? "",
      sort: input.sort ?? 0,
      enabled: input.enabled ?? true,
    });

    const saved = await this.repository.save(entity);
    return (await this.list(ctx)).find((item) => item.id === saved.id) as MenuItem;
  }

  async update(input: UpdateMenuDto, context?: Partial<MenuContext>): Promise<MenuItem> {
    const ctx = await this.resolveContext(context);
    const old = await this.repository.findOne({ where: { id: input.id, productId: ctx.productId, versionId: ctx.versionId } });
    if (!old) {
      throw new NotFoundException(`Menu ${input.id} not found`);
    }

    const next = {
      ...old,
      title: input.title ?? old.title,
      type: input.type ?? old.type,
      appId: input.appId === undefined ? (old.appId ?? "") : input.appId.trim(),
      appName: (input.type ?? old.type) === "APP" ? (input.appName ?? old.appName ?? input.title ?? old.title).trim() : "",
      path: input.path ?? old.path,
      permissionCode: this.getInputPermission(input, old.permissionCode),
      icon: input.icon ?? old.icon ?? "",
      sort: input.sort === undefined ? old.sort : input.sort,
      parentId: input.parentId ?? old.parentId,
      enabled: input.enabled ?? old.enabled,
    };

    await this.validateMenuRelation({
      ...ctx,
      id: old.id,
      parentId: next.parentId,
      type: next.type,
      appId: next.appId,
      appName: next.appName,
      path: next.path,
      permission: next.permissionCode,
    });

    const saved = await this.repository.save(this.repository.merge(old, next));
    if (old.type === "APP" && next.type === "APP" && (old.appId ?? "") !== next.appId) {
      await this.updateDescendantAppIds(ctx, old.id, old.appId ?? "", next.appId);
    }
    return (await this.list(ctx)).find((item) => item.id === saved.id) as MenuItem;
  }

  async delete(id: number, context?: Partial<MenuContext>): Promise<{ deletedIds: number[] }> {
    const ctx = await this.resolveContext(context);
    await this.ensureDraftContext(ctx);
    const exists = await this.repository.exist({ where: { id, productId: ctx.productId, versionId: ctx.versionId } });
    if (!exists) {
      throw new NotFoundException(`Menu ${id} not found`);
    }

    const list = await this.list(ctx);
    const deletedIds = this.collectChildrenIds(list, id);
    await this.repository.delete({ id: In(deletedIds), productId: ctx.productId, versionId: ctx.versionId });
    return { deletedIds };
  }

  async tree(context?: Partial<MenuContext>): Promise<MenuTreeItem[]> {
    return this.buildTree(await this.list(context), 0);
  }

  async exportJsonString(context?: Partial<MenuContext>): Promise<string> {
    return JSON.stringify(this.withExportAppIds(await this.tree(context)), null, 2);
  }

  async exportRuntimeMenuJsonString(context: MenuContext): Promise<string> {
    const version = await this.ensureVersion(context.productId, context.versionId);
    const tree = await this.tree(context);
    const runtimeTree = tree
      .filter((node) => node.type === "APP")
      .map((node) => this.toRuntimeAppMenu(node, version.version));
    return JSON.stringify(runtimeTree, null, 2);
  }

  async importJson(
    input: unknown,
    context?: Partial<MenuContext>,
  ): Promise<{ imported: number; iconImported: number; sortImported: number }> {
    const ctx = await this.resolveContext(context);
    await this.ensureDraftContext(ctx);
    const roots = this.normalizeImportRoots(input);
    let imported = 0;
    let iconImported = 0;
    let sortImported = 0;

    await this.repository.manager.transaction(async (manager) => {
      await manager.delete(ConfigMenuEntity, { productId: ctx.productId, versionId: ctx.versionId });

      const saveNode = async (node: ImportMenuNode, parentId: number, depth: number): Promise<void> => {
        if (depth > MAX_MENU_DEPTH) {
          throw new BadRequestException(`菜单层级不能超过 ${MAX_MENU_DEPTH} 层`);
        }

        const item = this.normalizeImportNode(node, parentId);
        const parentType = parentId === 0 ? "root" : item.parentType;
        if (!ALLOWED_PARENT_TYPES[item.type].includes(parentType)) {
          throw new BadRequestException(getParentTypeError(item.type));
        }

        if (item.type === "APP" && (!item.appId.trim() || !item.appName.trim())) {
          throw new BadRequestException(!item.appId.trim() ? "应用编码不能为空" : "应用名称不能为空");
        }

        if (item.type === "MENU" && !item.path.trim()) {
          throw new BadRequestException("菜单路由路径不能为空");
        }

        if (item.type === "BUTTON" && !item.permissionCode.trim()) {
          throw new BadRequestException("按钮权限码不能为空");
        }

        const saved = await manager.save(ConfigMenuEntity, {
          ...ctx,
          parentId,
          title: item.title,
          type: item.type,
          appId: item.appId,
          appName: item.type === "APP" ? item.appName : "",
          stableId: item.stableId,
          path: item.path,
          permissionCode: item.permissionCode,
          icon: item.icon,
          sort: item.sort,
          enabled: item.enabled,
        });
        imported += 1;
        if (item.icon) {
          iconImported += 1;
        }
        if (item.hasExplicitSort) {
          sortImported += 1;
        }

        for (const child of node.children ?? []) {
          child.parentType = item.type;
          await saveNode(child, saved.id, depth + 1);
        }
      };

      for (const root of roots) {
        await saveNode(root, 0, 1);
      }
    });

    return { imported, iconImported, sortImported };
  }

  async exportExcelBuffer(context?: Partial<MenuContext>): Promise<Buffer> {
    const list = await this.list(context);
    const sheet = XLSX.utils.json_to_sheet(
      list.map((item) => ({
        id: item.id,
        uuid: item.uuid,
        __id: item.__id,
        productId: item.productId,
        versionId: item.versionId,
        parentId: item.parentId,
        title: item.title,
        name: item.name,
        type: item.type,
        appId: item.appId,
        appName: item.appName,
        path: item.path,
        permission: item.permission,
        __appId: item.__appId,
        menuId: item.menuId,
        dirId: item.dirId,
        buttonId: item.buttonId,
        icon: item.icon,
        sort: item.sort,
        enabled: item.enabled,
        effectiveEnabled: item.effectiveEnabled,
      })),
    );
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "config_menu");
    return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
  }

  private async resolveContext(context?: Partial<MenuContext>): Promise<MenuContext> {
    await this.ensureDefaultContext();
    if (context?.productId && context?.versionId) {
      await this.ensureVersion(context.productId, context.versionId);
      return { productId: context.productId, versionId: context.versionId };
    }

    const product =
      (context?.productId ? await this.ensureProduct(context.productId) : null) ??
      (await this.productRepository.findOne({ where: { code: DEFAULT_PRODUCT_CODE } }));
    if (!product) {
      throw new BadRequestException("产品项目不存在");
    }

    const version =
      (context?.versionId ? await this.ensureVersion(product.id, context.versionId) : null) ??
      (await this.versionRepository.findOne({ where: { productId: product.id, isDefault: true } })) ??
      (await this.versionRepository.findOne({ where: { productId: product.id }, order: { id: "DESC" } }));
    if (!version) {
      throw new BadRequestException("菜单配置版本不存在");
    }

    return { productId: product.id, versionId: version.id };
  }

  private async ensureDefaultContext(): Promise<void> {
    let product = await this.productRepository.findOne({ where: { code: DEFAULT_PRODUCT_CODE } });
    if (!product) {
      product = await this.productRepository.save({
        code: DEFAULT_PRODUCT_CODE,
        name: "默认产品项目",
        description: "历史菜单配置自动迁移生成",
        enabled: true,
      });
    }
    let version = await this.versionRepository.findOne({ where: { productId: product.id, version: DEFAULT_VERSION } });
    if (!version) {
      version = await this.versionRepository.save({
        productId: product.id,
        version: DEFAULT_VERSION,
        name: "默认菜单版本",
        status: "draft",
        isDefault: true,
      });
    }
  }

  private async ensureProduct(productId: number): Promise<ConfigProductEntity> {
    const product = await this.productRepository.findOne({ where: { id: productId } });
    if (!product) {
      throw new BadRequestException("产品项目不存在");
    }
    if (!product.enabled) {
      throw new BadRequestException("产品项目已停用");
    }
    return product;
  }

  private async ensureVersion(productId: number, versionId: number): Promise<ConfigMenuVersionEntity> {
    await this.ensureProduct(productId);
    const version = await this.versionRepository.findOne({ where: { id: versionId, productId } });
    if (!version) {
      throw new BadRequestException("菜单配置版本不存在或不属于当前产品");
    }
    return version;
  }

  private async ensureVersionById(versionId: number): Promise<ConfigMenuVersionEntity> {
    const version = await this.versionRepository.findOne({ where: { id: versionId } });
    if (!version) {
      throw new NotFoundException(`Version ${versionId} not found`);
    }
    return version;
  }

  private async ensureDraftContext(context: MenuContext): Promise<void> {
    const version = await this.ensureVersion(context.productId, context.versionId);
    if (version.status !== "draft") {
      throw new BadRequestException("只有草稿版本允许编辑菜单");
    }
  }

  private buildTree(list: MenuItem[], parentId: number): MenuTreeItem[] {
    return list
      .filter((item) => item.parentId === parentId)
      .map((item) => ({
        ...item,
        children: this.buildTree(list, item.id),
      }));
  }

  private withExportAppIds(nodes: MenuTreeItem[]): MenuTreeItem[] {
    return nodes.map((node) => {
      const appId = node.appId || node.__appId || "";
      return {
        ...node,
        appId,
        __appId: node.__appId || appId || null,
        children: this.withExportAppIds(node.children ?? []),
      };
    });
  }

  private toRuntimeAppMenu(node: MenuTreeItem, version: string): RuntimeAppMenu {
    const appId = node.appId || node.__appId || String(node.id);
    return this.compactRuntimeObject<RuntimeAppMenu>({
      appId,
      appName: node.appName || node.name || node.title,
      name: node.name || node.title,
      version,
      uuid: String(node.uuid || node.__id || node.id),
      __id: node.__id || String(node.id),
      __appId: node.__appId || appId,
      children: (node.children ?? []).map((child) => this.toRuntimeMenuNode(child)),
    });
  }

  private toRuntimeMenuNode(node: MenuTreeItem): RuntimeMenuNode {
    const result = this.compactRuntimeObject<RuntimeMenuNode>({
      name: node.name || node.title,
      type: node.type === "APP" ? undefined : node.type,
      path: node.path,
      permission: node.permission,
      icon: node.icon,
      sort: node.sort,
      visible: node.enabled && node.effectiveEnabled,
      uuid: String(node.uuid || node.__id || node.id),
      __id: node.__id || String(node.id),
      __appId: node.__appId ?? undefined,
      dirId: node.dirId ?? undefined,
      menuId: node.menuId ?? undefined,
      buttonId: node.buttonId ?? undefined,
      children: (node.children ?? []).length > 0 ? node.children.map((child) => this.toRuntimeMenuNode(child)) : undefined,
    });

    if (!result.type) {
      throw new BadRequestException("运行时菜单不能包含嵌套应用节点");
    }
    return result;
  }

  private compactRuntimeObject<T extends object>(input: Record<string, unknown>): T {
    return Object.fromEntries(
      Object.entries(input).filter(([, value]) => {
        if (value === undefined || value === null || value === "") {
          return false;
        }
        if (Array.isArray(value) && value.length === 0) {
          return false;
        }
        return true;
      }),
    ) as T;
  }

  private async validateMenuRelation(input: {
    id?: number;
    productId: number;
    versionId: number;
    parentId: number;
    type: MenuType;
    appId: string;
    appName: string;
    path: string;
    permission: string;
  }) {
    await this.ensureDraftContext({ productId: input.productId, versionId: input.versionId });
    if (!MENU_TYPES.includes(input.type)) {
      throw new BadRequestException("菜单类型无效");
    }

    if (input.type === "APP" && !input.appId.trim()) {
      throw new BadRequestException("应用编码不能为空");
    }

    if (input.type === "APP" && !input.appName.trim()) {
      throw new BadRequestException("应用名称不能为空");
    }

    if (input.type === "MENU" && !input.path.trim()) {
      throw new BadRequestException("菜单路由路径不能为空");
    }

    if (input.type === "BUTTON" && !input.permission.trim()) {
      throw new BadRequestException("按钮权限码不能为空");
    }

    if (input.id && input.parentId === input.id) {
      throw new BadRequestException("上级菜单不能选择自身");
    }

    const menus = await this.repository.find({ where: { productId: input.productId, versionId: input.versionId } });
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

    return list.map((item) => ({ ...item, effectiveEnabled: effective.get(item.id) ?? item.enabled }));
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

  private async updateDescendantAppIds(
    context: MenuContext,
    rootId: number,
    previousAppId: string,
    nextAppId: string,
  ): Promise<void> {
    const menus = await this.repository.find({ where: { productId: context.productId, versionId: context.versionId } });
    const ids = this.collectEntityDescendantIds(menus, rootId);
    const inheritedValues = new Set(["", previousAppId, String(rootId)].filter((value) => value !== undefined));
    const targets = menus.filter((item) => ids.includes(item.id) && inheritedValues.has(item.appId ?? ""));
    if (targets.length === 0) {
      return;
    }
    await this.repository.update({ id: In(targets.map((item) => item.id)), productId: context.productId, versionId: context.versionId }, { appId: nextAppId });
  }

  private collectEntityDescendantIds(list: ConfigMenuEntity[], rootId: number): number[] {
    const ids: number[] = [];
    const queue = [rootId];
    while (queue.length > 0) {
      const currentId = queue.shift() as number;
      const children = list.filter((item) => item.parentId === currentId).map((item) => item.id);
      ids.push(...children);
      queue.push(...children);
    }
    return ids;
  }

  private toItem(entity: ConfigMenuEntity): MenuItem {
    const stableId = entity.stableId || String(entity.id);
    return {
      id: entity.id,
      uuid: stableId,
      __id: stableId,
      _id: stableId,
      productId: entity.productId,
      versionId: entity.versionId,
      parentId: entity.parentId,
      title: entity.title,
      name: entity.title,
      type: entity.type ?? "MENU",
      appId: entity.appId ?? "",
      appName: entity.appName ?? "",
      path: entity.path,
      permission: entity.permissionCode ?? "",
      permissionCode: entity.permissionCode ?? "",
      __appId: null,
      menuId: null,
      buttonId: null,
      dirId: null,
      icon: entity.icon ?? "",
      sort: entity.sort,
      enabled: entity.enabled ?? true,
      effectiveEnabled: entity.enabled ?? true,
    };
  }

  private withDerivedIds(list: MenuItem[]): MenuItem[] {
    const byId = new Map(list.map((item) => [item.id, item]));
    const appIdCache = new Map<number, string | null>();
    const resolveAppId = (item: MenuItem): string | null => {
      if (appIdCache.has(item.id)) {
        return appIdCache.get(item.id) ?? null;
      }
      if (item.appId) {
        appIdCache.set(item.id, item.appId);
        return item.appId;
      }
      const visited = new Set<number>();
      let current: MenuItem | undefined = item;
      while (current) {
        if (visited.has(current.id)) {
          appIdCache.set(item.id, null);
          return null;
        }
        visited.add(current.id);
        if (current.type === "APP") {
          const appId = current.appId || String(current.id);
          appIdCache.set(item.id, appId);
          return appId;
        }
        current = current.parentId === 0 ? undefined : byId.get(current.parentId);
      }
      appIdCache.set(item.id, null);
      return null;
    };

    return list.map((item) => ({
      ...item,
      uuid: item.__id || item.id,
      __id: item.__id || String(item.id),
      _id: item.__id || String(item.id),
      __appId: resolveAppId(item),
      menuId: item.type === "MENU" ? item.id : null,
      buttonId: item.type === "BUTTON" ? item.id : null,
      dirId: item.type === "DIR" ? item.id : null,
    }));
  }

  private getInputPermission(input: { permission?: string; permissionCode?: string }, fallback = ""): string {
    return input.permission ?? input.permissionCode ?? fallback;
  }

  private normalizeImportRoots(input: unknown): ImportMenuNode[] {
    const payload = typeof input === "string" ? JSON.parse(input) : input;
    const roots = Array.isArray(payload)
      ? payload
      : Array.isArray((payload as { menus?: unknown }).menus)
        ? (payload as { menus: unknown[] }).menus
        : Array.isArray((payload as { data?: unknown }).data)
          ? (payload as { data: unknown[] }).data
          : null;
    if (!roots) {
      throw new BadRequestException("菜单 JSON 格式无效");
    }
    return roots as ImportMenuNode[];
  }

  private normalizeImportNode(node: ImportMenuNode, parentId: number) {
    const rawType = node.type === undefined && parentId === 0 ? "APP" : String(node.type ?? "");
    if (!MENU_TYPES.includes(rawType as MenuType)) {
      throw new BadRequestException("菜单类型无效");
    }
    const type = rawType as MenuType;

    const title = String(node.title ?? node.name ?? "").trim();
    if (!title) {
      throw new BadRequestException("菜单名称不能为空");
    }

    const sortResult = this.readImportNumber(node, ["sort", "sortNo", "order", "orderNo", "rank", "sequence"], 0);
    const appId = String(node.appId ?? node.__appId ?? "").trim();
    const appName = String(node.appName ?? node.name ?? node.title ?? "").trim();
    const stableId = String(node.__id ?? node._id ?? node.uuid ?? node.id ?? "").trim();
    return {
      title,
      type,
      appId,
      appName,
      stableId,
      path: String(node.path ?? ""),
      permissionCode: String(node.permission ?? node.permissionCode ?? ""),
      icon: this.readImportString(node, ["icon", "iconName", "meta.icon", "meta.iconName", "meta.iconfont"]),
      sort: sortResult.value,
      hasExplicitSort: sortResult.found,
      enabled: typeof node.enabled === "boolean" ? node.enabled : true,
      parentType: node.parentType as MenuType | "root",
    };
  }

  private readImportString(node: ImportMenuNode, paths: string[], fallback = ""): string {
    for (const path of paths) {
      const value = this.readImportPath(node, path);
      if (typeof value === "string") {
        const normalized = value.trim();
        if (normalized) {
          return normalized;
        }
        continue;
      }
      if (typeof value === "number" || typeof value === "boolean") {
        return String(value);
      }
    }
    return fallback;
  }

  private readImportNumber(node: ImportMenuNode, paths: string[], fallback = 0): { value: number; found: boolean } {
    for (const path of paths) {
      const value = this.readImportPath(node, path);
      if (typeof value === "number" && Number.isFinite(value)) {
        return { value, found: true };
      }
      if (typeof value === "string" && value.trim() !== "") {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) {
          return { value: parsed, found: true };
        }
      }
    }
    return { value: fallback, found: false };
  }

  private readImportPath(node: ImportMenuNode, path: string): unknown {
    return path.split(".").reduce<unknown>((current, key) => {
      if (current && typeof current === "object" && key in current) {
        return (current as Record<string, unknown>)[key];
      }
      return undefined;
    }, node);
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
