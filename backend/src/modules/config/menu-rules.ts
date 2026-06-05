export type MenuType = "app" | "directory" | "menu" | "button";

export const MENU_TYPES: MenuType[] = ["app", "directory", "menu", "button"];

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

export const MAX_MENU_DEPTH = 10;

export function getParentTypeError(type: MenuType): string {
  const allowed = ALLOWED_PARENT_TYPES[type].map((item) => (item === "root" ? "主类目" : MENU_TYPE_LABEL[item]));
  return `${MENU_TYPE_LABEL[type]}的上级菜单必须是${allowed.join("、")}`;
}
