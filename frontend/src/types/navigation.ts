import type { Component } from "vue";

export interface SidebarMenuItem {
  key: string;
  title: string;
  icon?: Component;
  route?: string;
  children?: SidebarMenuItem[];
}
