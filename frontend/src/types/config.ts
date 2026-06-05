import type { MenuType } from "@/views/config/types";

export interface ConfigMenuItem {
  id: string;
  name: string;
  type?: MenuType;
  path: string;
  permissionCode?: string;
  order: number;
  enabled: boolean;
  effectiveEnabled?: boolean;
}
