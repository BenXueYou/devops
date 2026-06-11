export type MenuType = "APP" | "DIR" | "MENU" | "BUTTON";

export const MENU_TYPES: MenuType[] = ["APP", "DIR", "MENU", "BUTTON"];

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

export const MAX_MENU_DEPTH = 10;

export function getParentTypeError(type: MenuType): string {
  const allowed = ALLOWED_PARENT_TYPES[type].map((item) => (item === "root" ? "主类目" : MENU_TYPE_LABEL[item]));
  return `${MENU_TYPE_LABEL[type]}的上级菜单必须是${allowed.join("、")}`;
}
