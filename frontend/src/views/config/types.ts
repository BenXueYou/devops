export type MenuType = "APP" | "DIR" | "MENU" | "BUTTON";

export const MENU_TYPE_LABEL: Record<MenuType, string> = {
  APP: "应用",
  DIR: "目录",
  MENU: "菜单",
  BUTTON: "按钮",
};

export const ALLOWED_PARENT_TYPES: Record<MenuType, Array<MenuType | "root">> = {
  APP: ["root"],
  DIR: ["APP", "DIR"],
  MENU: ["APP", "DIR"],
  BUTTON: ["MENU"],
};

export const ALLOWED_CHILD_TYPES: Record<MenuType | "root", MenuType[]> = {
  root: ["APP"],
  APP: ["DIR", "MENU"],
  DIR: ["DIR", "MENU"],
  MENU: ["BUTTON"],
  BUTTON: [],
};

export interface MenuItem {
  id: number;
  uuid?: number;
  __id?: string;
  productId?: number;
  versionId?: number;
  parentId: number;
  title: string;
  name?: string;
  type: MenuType;
  appId?: string;
  appName?: string;
  path: string;
  permission?: string;
  permissionCode: string;
  __appId?: string | null;
  menuId?: number | null;
  buttonId?: number | null;
  dirId?: number | null;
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
