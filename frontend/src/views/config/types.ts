export type MenuType = "app" | "directory" | "menu" | "button";

export const MENU_TYPE_LABEL: Record<MenuType, string> = {
  app: "应用",
  directory: "目录",
  menu: "菜单",
  button: "按钮",
};

export const ALLOWED_PARENT_TYPES: Record<MenuType, Array<MenuType | "root">> = {
  app: ["root"],
  directory: ["app", "directory"],
  menu: ["app", "directory"],
  button: ["menu"],
};

export const ALLOWED_CHILD_TYPES: Record<MenuType | "root", MenuType[]> = {
  root: ["app"],
  app: ["directory", "menu"],
  directory: ["directory", "menu"],
  menu: ["button"],
  button: [],
};

export interface MenuItem {
  id: number;
  productId?: number;
  versionId?: number;
  parentId: number;
  title: string;
  name?: string;
  type: MenuType;
  path: string;
  permission?: string;
  permissionCode: string;
  icon: string;
  sort: number;
  enabled: boolean;
  effectiveEnabled?: boolean;
}

export interface MenuTreeItem extends MenuItem {
  children: MenuTreeItem[];
}

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

export interface ConfigProduct {
  id: number;
  code: string;
  name: string;
  description: string;
  enabled: boolean;
}

export type MenuConfigVersionStatus = "draft" | "published" | "deprecated";

export interface MenuConfigVersion {
  id: number;
  productId: number;
  version: string;
  name: string;
  status: MenuConfigVersionStatus;
  baseVersionId: number | null;
  isDefault: boolean;
  publishedAt: string | null;
}
