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

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}
